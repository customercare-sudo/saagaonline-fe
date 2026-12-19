const { corsHeaders } = require('../utils/cors');
const Stripe = require('stripe');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const { createOrderRecord } = require('../utils/createOrderRecord');
const { sendOrderConfirmationEmail, sendUnfulfilledPaymentAlert } = require('../utils/email');
const {
  getMinimumOrderAmount,
  computeSubtotal,
  savePendingCheckout,
  getPendingCheckout,
  orderExists,
} = require('../utils/checkout');
const { getConsentVersion, isConsentEnforced, getAcceptedConsentVersion } = require('../utils/consent');

const secretsClient = new SecretsManagerClient({ region: process.env.REGION || 'ap-southeast-1' });
let stripeInstance = null;

const getStripe = async () => {
  if (stripeInstance) return stripeInstance;
  const response = await secretsClient.send(
    new GetSecretValueCommand({ SecretId: process.env.STRIPE_SECRET_ARN })
  );
  stripeInstance = Stripe(response.SecretString);
  return stripeInstance;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The webhook can arrive a few ms before the app's own /payment/confirm has
// written the order. Re-check for a short while before treating it as lost.
const orderAppearsSoon = async (orderId) => {
  const delayMs = parseInt(process.env.WEBHOOK_RECHECK_MS || '4000', 10);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (await orderExists(orderId)) return true;
    await sleep(delayMs);
  }
  return orderExists(orderId);
};

let webhookSecretCache = null;
const getWebhookSecret = async () => {
  if (webhookSecretCache) return webhookSecretCache;
  const response = await secretsClient.send(
    new GetSecretValueCommand({ SecretId: process.env.STRIPE_WEBHOOK_SECRET_ARN })
  );
  webhookSecretCache = response.SecretString.trim();
  return webhookSecretCache;
};

// Consent context for an order: what the user accepted, and (only when consent
// is enforced) what version would have been required.
const getTermsContext = async (userId) => {
  try {
    return {
      termsVersionAccepted: (await getAcceptedConsentVersion(userId)) || undefined,
      requiredTermsVersion: isConsentEnforced() ? getConsentVersion() : undefined,
    };
  } catch (err) {
    // Never fail an order over a consent lookup.
    console.error('Could not read consent for order:', err.message);
    return {};
  }
};

const headers = corsHeaders;
const getUserId = (event) => event.requestContext.authorizer.claims.sub;
const getUserEmail = (event) => event.requestContext.authorizer.claims.email;

/**
 * Create Stripe Payment Intent
 *
 * Body: { amount, currency?, orderId?, checkout? }
 *   checkout = { items, shippingAddress, notes?, shippingDateId?, couponId?, couponCode?, discountAmount? }
 *
 * Enforces the minimum order (MIN_ORDER_AMOUNT) on the pre-coupon item
 * subtotal BEFORE any money can move. When `checkout` is supplied it is
 * saved against the PaymentIntent so the Stripe webhook can create the order
 * even if the app never calls /payment/confirm.
 */
module.exports.createPaymentIntent = async (event) => {
  try {
    const userId = getUserId(event);
    const userEmail = getUserEmail(event);
    const body = JSON.parse(event.body);
    const { amount, currency = 'sgd', orderId } = body;
    // Accept the details nested under `checkout` or flat on the body.
    const checkout = body.checkout || (Array.isArray(body.items) ? body : null);

    if (!amount || amount <= 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid amount' }),
      };
    }

    // Terms & privacy consent must be on file before any money can move
    // (only once ENFORCE_CONSENT is switched on, so older app builds keep working).
    if (isConsentEnforced()) {
      const accepted = await getAcceptedConsentVersion(userId);
      if (accepted !== getConsentVersion()) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({
            error: 'Please accept the updated terms and privacy policy to continue',
            code: 'CONSENT_REQUIRED',
            currentConsentVersion: getConsentVersion(),
          }),
        };
      }
    }

    // Minimum order: measured on the item subtotal before coupons. With item
    // details we price from the Products table; without them (older app
    // builds) amount + claimed discount is the best available estimate.
    const minimumOrderAmount = getMinimumOrderAmount();
    const hasItems = checkout && Array.isArray(checkout.items) && checkout.items.length > 0;
    const claimedDiscount = parseFloat(checkout ? checkout.discountAmount : body.discountAmount) || 0;
    const subtotal = hasItems
      ? await computeSubtotal(checkout.items)
      : Math.round((parseFloat(amount) + claimedDiscount) * 100) / 100;

    if (subtotal < minimumOrderAmount) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: `Minimum order amount of SGD ${minimumOrderAmount.toFixed(2)} required (before discounts)`,
          code: 'MIN_ORDER_NOT_MET',
          minimumOrderAmount,
          subtotal,
        }),
      };
    }

    // PayNow: the intent is created AND confirmed server-side so we can hand back the QR image.
    // (Card intents are confirmed client-side by Stripe Elements.) PayNow is SGD-only.
    const isPayNow = body.paymentMethodType === 'paynow';

    const stripe = await getStripe();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: isPayNow ? 'sgd' : currency.toLowerCase(),
      metadata: {
        userId,
        userEmail,
        orderId: orderId || '',
      },
      ...(isPayNow ? { payment_method_types: ['paynow'] } : { automatic_payment_methods: { enabled: true } }),
    });

    if (hasItems && checkout.shippingAddress) {
      try {
        await savePendingCheckout({
          paymentIntentId: paymentIntent.id,
          userId,
          userEmail,
          amount: paymentIntent.amount / 100,
          checkout: {
            items: checkout.items,
            shippingAddress: checkout.shippingAddress,
            notes: checkout.notes,
            shippingDateId: checkout.shippingDateId,
            couponId: checkout.couponId,
            couponCode: checkout.couponCode,
            discountAmount: checkout.discountAmount,
          },
        });
      } catch (err) {
        // Never let a payment start without a saved checkout to build its order from.
        // Cancel the unpaid intent so it can't be paid, and make the app retry.
        console.error(`Failed to save pending checkout for ${paymentIntent.id}:`, err.message);
        try {
          await stripe.paymentIntents.cancel(paymentIntent.id);
        } catch (cancelErr) {
          console.error(`Could not cancel intent ${paymentIntent.id}:`, cancelErr.message);
        }
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ error: 'Could not start checkout, please try again', code: 'CHECKOUT_SAVE_FAILED' }),
        };
      }
    }

    if (isPayNow) {
      const confirmed = await stripe.paymentIntents.confirm(paymentIntent.id, {
        payment_method_data: { type: 'paynow' },
      });
      const qr = confirmed.next_action && confirmed.next_action.paynow_display_qr_code;
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          clientSecret: confirmed.client_secret,
          paymentIntentId: confirmed.id,
          qrImageUrl: qr ? qr.image_url_png : null,
          hostedInstructionsUrl: qr ? qr.hosted_instructions_url : null,
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      }),
    };
  } catch (error) {
    console.error('Error creating payment intent:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Could not create payment intent', details: error.message }),
    };
  }
};

/**
 * Confirm payment AND create order atomically.
 *
 * Accepts the full order payload so the order is created in one step.
 * Uses paymentIntentId as the orderId — idempotent: retrying the same
 * request returns the already-created order without duplicating it.
 *
 * Body: { paymentIntentId, items, shippingAddress, totalAmount,
 *         notes?, shippingDateId?, couponId?, couponCode?, discountAmount? }
 */
module.exports.confirmPayment = async (event) => {
  try {
    const userId = getUserId(event);
    const userEmail = getUserEmail(event);
    const body = JSON.parse(event.body);

    const {
      paymentIntentId,
      items,
      shippingAddress,
      totalAmount,
      notes,
      shippingDateId,
      couponId,
      couponCode,
      discountAmount,
    } = body;

    if (!paymentIntentId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'paymentIntentId is required' }),
      };
    }

    // Status-check mode: the web app's PayNow QR screen polls with just { paymentIntentId }
    // and needs { status, amount, currency } back. (Full payloads below create the order.)
    if ((!items || items.length === 0) && !shippingAddress) {
      const stripe = await getStripe();
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (pi.metadata && pi.metadata.userId && pi.metadata.userId !== userId) {
        return {
          statusCode: 403,
          headers,
          body: JSON.stringify({ error: 'Payment does not belong to this user' }),
        };
      }
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ status: pi.status, amount: pi.amount / 100, currency: pi.currency }),
      };
    }

    if (!items || items.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'items are required' }),
      };
    }

    if (!shippingAddress) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'shippingAddress is required' }),
      };
    }

    // Verify payment with Stripe
    const stripe = await getStripe();
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Payment has not succeeded',
          status: paymentIntent.status,
        }),
      };
    }

    // The payment must belong to the caller.
    if (paymentIntent.metadata && paymentIntent.metadata.userId && paymentIntent.metadata.userId !== userId) {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Payment does not belong to this user' }),
      };
    }

    // Money has moved, so never reject here (the minimum order is enforced when
    // the intent is created). Stripe's amount is the authoritative total.
    const chargedAmount = paymentIntent.amount / 100;

    // Create order atomically — idempotent via paymentIntentId as orderId
    const { order, alreadyExisted } = await createOrderRecord(
      paymentIntentId,
      userId,
      { items, shippingAddress, totalAmount: chargedAmount, notes, shippingDateId, couponId, couponCode, discountAmount, paymentIntentId, customerEmail: userEmail, paymentCaptured: true, ...(await getTermsContext(userId)) }
    );

    if (!alreadyExisted) {
      try {
        await sendOrderConfirmationEmail(order, userEmail);
      } catch (err) {
        console.error('Order email error:', err.message);
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: paymentIntent.status,
        order,
        alreadyExisted,
      }),
    };
  } catch (error) {
    console.error('Error confirming payment:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Could not confirm payment', details: error.message }),
    };
  }
};

/**
 * Stripe webhook (payment_intent.succeeded) — creates the order server-side so
 * a paid checkout is never lost when the app doesn't call /payment/confirm
 * (closed tab, PayNow approved after the app stopped polling).
 *
 * Public endpoint (no Cognito / API key): authenticity is established by
 * verifying the Stripe signature. Idempotent with /payment/confirm because
 * both use paymentIntentId as the orderId.
 */
module.exports.stripeWebhook = async (event) => {
  const signature = event.headers && (event.headers['Stripe-Signature'] || event.headers['stripe-signature']);
  const rawBody = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;

  let stripeEvent;
  try {
    const stripe = await getStripe();
    stripeEvent = stripe.webhooks.constructEvent(rawBody, signature, await getWebhookSecret());
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid signature' }) };
  }

  if (stripeEvent.type !== 'payment_intent.succeeded') {
    return { statusCode: 200, body: JSON.stringify({ received: true, ignored: stripeEvent.type }) };
  }

  const paymentIntent = stripeEvent.data.object;
  const meta = paymentIntent.metadata || {};

  try {
    const pending = await getPendingCheckout(paymentIntent.id);

    if (!pending) {
      // No saved checkout (older app build, or intent not created via our API).
      // Retrying can't help, so acknowledge and alert a human — unless the app's
      // own /payment/confirm already created the order.
      if (!(await orderAppearsSoon(paymentIntent.id))) {
        console.error(
          `[UNFULFILLED_PAYMENT] ${paymentIntent.id} ${paymentIntent.amount / 100} ${paymentIntent.currency} user=${meta.userId} has no saved checkout — create the order manually or refund`
        );
        await sendUnfulfilledPaymentAlert({
          paymentIntentId: paymentIntent.id,
          amount: paymentIntent.amount / 100,
          currency: paymentIntent.currency,
          userEmail: meta.userEmail,
          userId: meta.userId,
        });
      }
      return { statusCode: 200, body: JSON.stringify({ received: true, orderCreated: false }) };
    }

    const { order, alreadyExisted } = await createOrderRecord(paymentIntent.id, pending.userId, {
      ...pending.checkout,
      totalAmount: paymentIntent.amount / 100,
      paymentIntentId: paymentIntent.id,
      customerEmail: pending.userEmail,
      paymentCaptured: true,
      ...(await getTermsContext(pending.userId)),
    });

    if (!alreadyExisted) {
      try {
        await sendOrderConfirmationEmail(order, pending.userEmail);
      } catch (err) {
        console.error('Order email error:', err.message);
      }
    }

    return { statusCode: 200, body: JSON.stringify({ received: true, orderCreated: !alreadyExisted }) };
  } catch (error) {
    // 5xx makes Stripe retry the delivery (for up to 3 days), so a transient failure can't lose the order.
    console.error(`Webhook failed to create order for ${paymentIntent.id}:`, error);
    return { statusCode: 500, body: JSON.stringify({ error: 'Could not create order' }) };
  }
};

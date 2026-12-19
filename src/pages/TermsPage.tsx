import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { MIN_ORDER_AMOUNT } from '@/lib/constants';

const H2 = 'font-display font-semibold text-base text-[#07302A]';

export default function TermsPage() {
  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Terms of Service" showBack />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 text-sm leading-relaxed text-[#07302A]">
        <p className="text-[#6D8F89]">Last updated: October 24, 2026</p>

        <p>
          These Terms of Service ("Terms") govern your use of the Saaga Online website (shop.saagaonline.com) and mobile app
          ("Saaga Online", "we", "us"). By creating an account, using the app or placing an order, you agree to these Terms
          and to our <Link to="/privacy" className="text-[#0FB981] underline">Privacy Policy</Link>.
        </p>

        <section className="space-y-2">
          <h2 className={H2}>Your Account</h2>
          <p>
            You must provide accurate details when you sign up and keep your password confidential. You are responsible for
            activity under your account. Tell us promptly if you suspect unauthorised use.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Orders and Minimum Order</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              The minimum order is ${MIN_ORDER_AMOUNT}, calculated on the value of the items in your cart before any coupon or
              promotion is applied.
            </li>
            <li>An order is placed when your payment is successful and we have recorded it. You will receive a confirmation email.</li>
            <li>Product availability can change. If an item cannot be supplied we will contact you and, where appropriate, refund that item.</li>
            <li>Prices are shown in Singapore dollars and may change without notice; the price at checkout applies to your order.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Payment</h2>
          <p>
            Payments by card and PayNow are processed securely by Stripe. We do not store your card details. By paying you
            confirm you are authorised to use the chosen payment method.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Delivery</h2>
          <p>
            Delivery is free. Orders are delivered on the scheduled delivery dates shown at checkout, and the estimated dates are
            indicative rather than guaranteed. Please make sure your delivery address and phone number are correct and that
            someone can receive the order.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Cancellations, Returns and Refunds</h2>
          <p>
            If there is a problem with your order, such as a missing, damaged or incorrect item, contact customer care as soon as
            possible after delivery. Refunds are made to the original payment method where an order cannot be fulfilled or a valid
            claim is accepted. Nothing in these Terms limits your rights under applicable consumer protection law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Rewards Points, Lucky Spin and Invites</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Earning.</strong> Points are added to your account for eligible orders once they are delivered and any waiting
              period has passed. If an order is cancelled or refunded, the points earned from it are removed.
            </li>
            <li>
              <strong>Value.</strong> Points have no cash value, cannot be sold or transferred, and may expire as shown in the app.
              The conversion rate and any limits on using points are shown on the Rewards page and may change.
            </li>
            <li>
              <strong>Lucky spin.</strong> Each account gets one free spin per calendar month (Singapore time). The prize is
              chosen at random by our system and is added to your points balance.
            </li>
            <li>
              <strong>Invites.</strong> When a friend joins with your invite code, you both earn the points shown in the app after
              their first order of S${MIN_ORDER_AMOUNT} or more (before discounts) has been delivered. Invite codes are for new customers who have
              not yet ordered. If that order is cancelled, both rewards are removed. Invite rewards are not given where accounts
              appear to belong to the same person or household, for example a matching phone number or delivery address.
            </li>
            <li>
              <strong>Misuse.</strong> We may withhold or remove points, and suspend accounts, where points were obtained through
              abuse, fraud or error. We may change, pause or end the rewards programme at any time.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Acceptable Use</h2>
          <p>
            Do not misuse the service: no attempts to disrupt or gain unauthorised access to it, no fraudulent orders or payments,
            and no automated scraping or abuse of our systems. We may suspend or close accounts that do.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Liability</h2>
          <p>
            We take care to describe products accurately, but images and descriptions are for guidance. To the extent permitted by
            law, we are not liable for indirect or consequential losses, and our total liability for any order is limited to the
            amount you paid for it.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Changes to These Terms</h2>
          <p>
            We may update these Terms or the Privacy Policy from time to time. When we make material changes you will be asked to
            review and agree again before continuing to use the app.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Contact Us</h2>
          <p>
            Questions about these Terms can be sent to{' '}
            <a href="mailto:customercare@saagaonline.com" className="text-[#0FB981] underline">
              customercare@saagaonline.com
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}

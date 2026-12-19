import { PageHeader } from '@/components/PageHeader';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Privacy Policy" showBack />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 text-sm leading-relaxed text-[#07302A]">
        <p className="text-[#6D8F89]">Last updated: October 24, 2026</p>

        <p>
          Saaga Online ("we", "us", "our") operates the shop.saagaonline.com website and the
          Saaga Online mobile app. This Privacy Policy explains what information we collect,
          how we use it, and the choices you have.
        </p>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Information We Collect</h2>
          <p>When you create an account, browse, or place an order, we may collect:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Contact details: name, email address, phone number</li>
            <li>Delivery address(es) you save to your account</li>
            <li>Order history and cart contents</li>
            <li>Payment information — processed directly by Stripe; we never receive or store your full card number</li>
            <li>Basic device/usage information (e.g. app version, crash logs) for reliability purposes</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">How We Use Your Information</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To process and deliver your orders</li>
            <li>To send order confirmations and delivery updates</li>
            <li>To provide customer support</li>
            <li>To improve our products and service</li>
            <li>
              To run the rewards programme (points, monthly spin and invite rewards) and to detect misuse, for example by
              comparing phone numbers and delivery addresses between an inviter and the friend they invite
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Payment Processing</h2>
          <p>
            All card and PayNow payments are processed by Stripe, Inc. Card details are entered
            directly into Stripe's secure payment interface and never pass through our servers.
            Stripe's own privacy policy governs how they handle payment data:{' '}
            <a
              href="https://stripe.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0FB981] underline"
            >
              stripe.com/privacy
            </a>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Data Sharing</h2>
          <p>
            We do not sell your personal information. We share data only with service providers
            necessary to operate our business — payment processing (Stripe), delivery logistics,
            and hosting/infrastructure providers (AWS) — solely to fulfil your orders and operate
            the service.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Data Retention</h2>
          <p>
            We retain your account and order information for as long as your account is active,
            or as needed to comply with legal, accounting, or reporting obligations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Your Choices</h2>
          <p>
            You can review and update your profile and saved addresses at any time in the app.
            To request deletion of your account or data, contact us using the details below.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display font-semibold text-base text-[#07302A]">Contact Us</h2>
          <p>
            Questions about this policy or your data can be sent to{' '}
            <a href="mailto:customercare@saagaonline.com" className="text-[#0FB981] underline">
              customercare@saagaonline.com
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}

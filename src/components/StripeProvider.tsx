import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { ReactNode } from 'react';

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_live_51TF64Z0ly1TnVyUmL4MfCMlBEZSMc2E4dNxzIBMt5CQz1PO1nJBejOjyJ8aghPSDi7v4Z2X62JE7rWW76rgLE9yO00QZFwYNb5';

const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

interface StripeProviderProps {
  children: ReactNode;
  clientSecret?: string;
}

export function StripeProvider({ children, clientSecret }: StripeProviderProps) {
  if (!clientSecret) {
    return <>{children}</>;
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: 'stripe',
          variables: {
            colorPrimary: 'hsl(142, 71%, 45%)',
            borderRadius: '12px',
            fontFamily: 'system-ui, sans-serif',
          },
        },
      }}
    >
      {children}
    </Elements>
  );
}

export { stripePromise };

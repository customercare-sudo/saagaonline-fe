import { useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { MessageCircle, Phone, Mail, HelpCircle, Package, CreditCard, MapPin, User, Truck, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { toast } from 'sonner';

const faqItems = [
  {
    category: 'Orders',
    icon: Package,
    questions: [
      {
        q: 'How do I track my order?',
        a: 'You can track your order in the "My Orders" section of your profile. Each order has a status that shows where your order is in the delivery process.',
      },
      {
        q: 'Can I cancel my order?',
        a: 'Yes, orders can be cancelled if the status has not changed from "Pending". Go to your order details and tap the "Cancel Order" button if available. Once the order status changes to "Processing" or later, cancellation may not be possible.',
      },
      {
        q: 'How do I cancel my order?',
        a: 'To cancel an order: 1) Go to "My Orders" from your profile, 2) Find the order you want to cancel, 3) Tap on it to view details, 4) If the "Cancel Order" button is visible, tap it to cancel. Note: You can only cancel orders that are still in "Pending" status.',
      },
    ],
  },
  {
    category: 'Delivery',
    icon: Truck,
    questions: [
      {
        q: 'What are the delivery times?',
        a: 'We deliver based on scheduled delivery dates. You can see the next available delivery date on the home page. Orders must be placed before the "Order Window Close" date to be included in that delivery batch.',
      },
      {
        q: 'When will my order be delivered?',
        a: 'Delivery dates are shown during checkout. Each delivery batch has a specific delivery date. You can view the estimated delivery date on the order confirmation and in your order details.',
      },
      {
        q: 'Do you deliver to my area?',
        a: 'We currently deliver across Singapore. Enter your postal code during checkout to confirm delivery availability.',
      },
      {
        q: 'What if I\'m not home during delivery?',
        a: 'Our delivery partners will contact you before delivery. You can also leave delivery instructions in your address notes.',
      },
    ],
  },
  {
    category: 'Payments',
    icon: CreditCard,
    questions: [
      {
        q: 'What payment methods do you accept?',
        a: 'We accept credit/debit cards (Visa, Mastercard, AMEX) processed securely via Stripe.',
      },
      {
        q: 'Is my payment information secure?',
        a: 'Yes, all payment information is encrypted and processed through secure payment gateways. We never store your full card details.',
      },
    ],
  },
  {
    category: 'Account',
    icon: User,
    questions: [
      {
        q: 'How do I reset my password?',
        a: 'Go to the sign-in page and click "Forgot password?". Enter your email and we\'ll send you a reset code.',
      },
      {
        q: 'How do I update my profile?',
        a: 'Go to Profile > Settings to update your name, phone number, and other account details.',
      },
    ],
  },
  {
    category: 'Cancellations',
    icon: XCircle,
    questions: [
      {
        q: 'What is the cancellation policy?',
        a: 'Orders can be cancelled while they are in "Pending" status. Once an order moves to "Processing", "Shipped", or "Delivered" status, it cannot be cancelled. Refunds for cancelled orders will be processed within 5-7 business days.',
      },
      {
        q: 'Why can\'t I cancel my order?',
        a: 'If you don\'t see the cancel button, it means your order has already been processed or shipped. Orders can only be cancelled while in "Pending" status. For already processed orders, please contact our support team.',
      },
    ],
  },
];

export default function SupportPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsSubmitting(true);

    try {
      const id = crypto.randomUUID();
      const { error } = await supabase.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'contact-form-confirmation',
          recipientEmail: 'customercare@saagaonline.com',
          idempotencyKey: `contact-${id}`,
          templateData: { name: name.trim(), message: message.trim() },
        },
      });

      if (error) throw error;

      toast.success('Message sent successfully! We\'ll get back to you soon.');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      console.error('Failed to send message:', err);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PageHeader title="Help & Support" showBack />

      <div className="p-4 space-y-6">
        {/* Quick Contact */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-3"
        >
          <a
            href="tel:+6512345678"
            className="bg-card rounded-2xl p-4 shadow-card flex flex-col items-center gap-2 hover:bg-secondary/50 transition-colors"
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Phone className="w-5 h-5 text-primary" />
            </div>
            <span className="font-medium text-sm">Call Us</span>
          </a>
          <a
            href="mailto:customercare@saagaonline.com"
            className="bg-card rounded-2xl p-4 shadow-card flex flex-col items-center gap-2 hover:bg-secondary/50 transition-colors"
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <span className="font-medium text-sm">Email Us</span>
          </a>
        </motion.div>

        {/* FAQ Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            Frequently Asked Questions
          </h2>

          {faqItems.map((category, idx) => (
            <div key={category.category} className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <category.icon className="w-4 h-4 text-muted-foreground" />
                <h3 className="font-semibold text-sm text-muted-foreground">
                  {category.category}
                </h3>
              </div>
              <Accordion type="single" collapsible className="bg-card rounded-xl shadow-card">
                {category.questions.map((item, qIdx) => (
                  <AccordionItem
                    key={qIdx}
                    value={`${idx}-${qIdx}`}
                    className="border-b border-border last:border-b-0"
                  >
                    <AccordionTrigger className="px-4 py-3 text-left text-sm hover:no-underline">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-3 text-sm text-muted-foreground">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </motion.div>

        {/* Contact Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl p-4 shadow-card"
        >
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Send us a Message
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="How can we help you?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send Message'}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

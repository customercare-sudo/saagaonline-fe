import { useState } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, Phone, Mail, ChevronRight, HelpCircle, Package, CreditCard, MapPin, User } from 'lucide-react';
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
        a: 'Orders can be cancelled within 30 minutes of placing them. After that, please contact our support team for assistance.',
      },
      {
        q: 'What is your delivery time?',
        a: 'We deliver within 2-4 hours for orders placed before 6 PM. Orders placed after 6 PM will be delivered the next day.',
      },
    ],
  },
  {
    category: 'Payments',
    icon: CreditCard,
    questions: [
      {
        q: 'What payment methods do you accept?',
        a: 'We accept credit/debit cards (Visa, Mastercard, AMEX), PayNow, and Cash on Delivery.',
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
    category: 'Delivery',
    icon: MapPin,
    questions: [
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
];

export default function SupportPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    toast.success('Message sent! We\'ll get back to you soon.');
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PageHeader title="Help & Support" />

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
            href="mailto:support@saagaonline.com"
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

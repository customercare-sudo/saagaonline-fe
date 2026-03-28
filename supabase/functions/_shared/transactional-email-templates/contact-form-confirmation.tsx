import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = "Saaga Online"

interface ContactConfirmationProps {
  name?: string
  message?: string
}

const ContactConfirmationEmail = ({ name, message }: ContactConfirmationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Thanks for reaching out to {SITE_NAME}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>
          {name ? `Thank you, ${name}!` : 'Thank you for reaching out!'}
        </Heading>
        <Text style={text}>
          We have received your message and our team will get back to you as soon as possible.
        </Text>
        {message && (
          <>
            <Hr style={hr} />
            <Text style={labelText}>Your message:</Text>
            <Text style={messageText}>{message}</Text>
          </>
        )}
        <Hr style={hr} />
        <Text style={footer}>Best regards,{'\n'}The {SITE_NAME} Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ContactConfirmationEmail,
  subject: 'Thanks for contacting Saaga Online',
  displayName: 'Contact form confirmation',
  previewData: { name: 'Jane', message: 'I have a question about my order.' },
  to: 'customercare@saagaonline.com',
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }
const container = { padding: '20px 25px', maxWidth: '560px', margin: '0 auto' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#0f4a3c', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#55575d', lineHeight: '1.6', margin: '0 0 20px' }
const labelText = { fontSize: '12px', color: '#999999', margin: '0 0 4px', textTransform: 'uppercase' as const, letterSpacing: '0.5px' }
const messageText = { fontSize: '14px', color: '#333333', lineHeight: '1.5', margin: '0 0 20px', padding: '12px 16px', backgroundColor: '#f4faf7', borderRadius: '8px', borderLeft: '3px solid #11b981' }
const hr = { borderColor: '#e5e7eb', margin: '20px 0' }
const footer = { fontSize: '12px', color: '#999999', margin: '20px 0 0', whiteSpace: 'pre-line' as const }

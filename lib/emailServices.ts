// lib/emailService.ts
import { Resend } from 'resend';

// Created on first use so a build without RESEND_API_KEY doesn't fail.
let client: Resend | null = null;
function resend() {
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

// The sender must be on a domain verified in Resend (tobiadetimehin.com is).
const FROM = process.env.EMAIL_FROM || 'Tobi The Artist <hello@tobiadetimehin.com>';
// Comma-separated list of who gets notified.
const TO = (process.env.EMAIL_TO || 'hello@tobiadetimehin.com')
  .split(',')
  .map((address) => address.trim())
  .filter(Boolean);

interface EmailData {
  type: 'subscription' | 'contact';
  data: any;
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const sendNotificationEmail = async ({ type, data }: EmailData) => {
  try {
    let subject = '';
    let htmlContent = '';
    let replyTo: string | undefined;

    switch (type) {
      case 'subscription':
        subject = 'New Newsletter Subscription';
        htmlContent = `
          <h2>New Newsletter Subscription</h2>
          ${data.firstName ? `<p><strong>First name:</strong> ${escapeHtml(data.firstName)}</p>` : ''}
          <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
          <p><strong>Subscribed at:</strong> ${new Date().toLocaleString()}</p>
        `;
        break;

      case 'contact':
        subject = 'New Contact Form Submission';
        replyTo = data.email;
        htmlContent = `
          <h2>New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}</p>
          <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
          <p><strong>Receive Newsletters:</strong> ${escapeHtml(data.receiveNewsletters)}</p>
          <p><strong>Message:</strong></p>
          <p style="background-color: #f5f5f5; padding: 10px; border-radius: 5px; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
          <p><strong>Submitted at:</strong> ${new Date().toLocaleString()}</p>
        `;
        break;

    }

    const result = await resend().emails.send({
      from: FROM,
      to: TO,
      replyTo,
      subject,
      html: htmlContent,
    });

    // Resend reports rejected sends in the result instead of throwing.
    if (result.error) {
      console.error('Email sending error:', result.error);
      return { success: false, error: result.error };
    }

    return { success: true, result };
  } catch (error) {
    console.error('Email sending error:', error);
    return { success: false, error };
  }
};

// Custom events start the automations Tobi builds in Resend (Automations),
// e.g. a welcome email on 'newsletter.subscribed' or a reply on
// 'enquiry.submitted'. The event name must match the automation's trigger.
// The SDK version in use predates events, so this calls the API directly.
export type ResendEvent = 'newsletter.subscribed' | 'enquiry.submitted';

/** Sends a custom event to Resend for this email address. Returns false if Resend refused it. */
export async function sendEvent(event: ResendEvent, email: string, payload: Record<string, unknown> = {}) {
  try {
    const response = await fetch('https://api.resend.com/events/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ event, email, payload }),
    });
    if (!response.ok) {
      console.error(`Resend event error (${event}):`, response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Resend event error (${event}):`, error);
    return false;
  }
}

/**
 * Saves a person's name on their Resend contact, creating the contact if needed.
 * Tobi's automations greet people with the contact's first name ("Hi there" when
 * it's empty), so this must run before the event is sent. Blank names are left
 * out rather than saved, so they never wipe a name Resend already has.
 * Returns false if Resend refused it.
 */
export async function saveContactName(email: string, firstName?: string, lastName?: string) {
  const request = (method: 'PATCH' | 'POST', url: string, body: object) =>
    fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const name: Record<string, string> = {};
  if (firstName?.trim()) name.first_name = firstName.trim();
  if (lastName?.trim()) name.last_name = lastName.trim();
  if (Object.keys(name).length === 0) return true;

  try {
    let response = await request('PATCH', `https://api.resend.com/contacts/${encodeURIComponent(email)}`, name);
    if (response.status === 404) {
      response = await request('POST', 'https://api.resend.com/contacts', { email, ...name });
    }
    if (!response.ok) {
      console.error('Resend contact name error:', response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error('Resend contact name error:', error);
    return false;
  }
}

// Newsletter subscribers are also kept as contacts in a Resend audience so
// newsletters can be sent from Resend (Broadcasts), which adds the unsubscribe
// link. Uses RESEND_AUDIENCE_ID if set, otherwise the account's first audience.
let audienceId: string | null = process.env.RESEND_AUDIENCE_ID || null;

async function newsletterAudience() {
  if (audienceId) return audienceId;
  const { data, error } = await resend().audiences.list();
  if (error) throw new Error(error.message);
  audienceId = data?.data[0]?.id ?? null;
  if (!audienceId) throw new Error('No audience found in Resend');
  return audienceId;
}

/** Adds an address to the Resend newsletter audience. Returns false if Resend refused it. */
export async function addToNewsletter(email: string) {
  try {
    const { error } = await resend().contacts.create({ audienceId: await newsletterAudience(), email, unsubscribed: false });
    if (error) {
      console.error('Resend contact error:', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Resend contact error:', error);
    return false;
  }
}

/** Removes an address from the Resend newsletter audience. */
export async function removeFromNewsletter(email: string) {
  try {
    const { error } = await resend().contacts.remove({ audienceId: await newsletterAudience(), email });
    if (error && error.name !== 'not_found') {
      console.error('Resend contact error:', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Resend contact error:', error);
    return false;
  }
}

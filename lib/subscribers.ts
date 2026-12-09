import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { addToNewsletter, saveContactName, sendEvent, sendNotificationEmail } from '@/lib/emailServices';

export function normalizeEmail(email: unknown) {
  const value = String(email ?? '').trim().toLowerCase();
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value) ? value : '';
}

/** Tidies an optional first name from a form: trimmed, single-spaced, at most 50 characters, '' if blank. */
export function normalizeFirstName(name: unknown) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 50);
}

/**
 * Signs an address up for the newsletter. Each subscriber is stored once, under
 * subscriptions/{email}; the rules only allow creating that document, so a
 * repeat sign-up is refused by Firestore and reported as already subscribed.
 * New subscribers are also added to Resend and, if `notify`, emailed to Tobi.
 * The first name is saved on the Resend contact so the welcome email can greet
 * them by name. Subscribers from before names were asked for have none, and
 * their emails fall back to "Hi there".
 */
export async function subscribe(email: string, source: 'newsletter' | 'contact form', notify = true, firstName = '') {
  const [saved, inResend] = await Promise.all([
    setDoc(doc(db, 'subscriptions', email), {
      email,
      ...(firstName ? { firstName } : {}),
      source,
      subscribedAt: serverTimestamp(),
      status: 'active',
    }).then(
      () => 'new' as const,
      (error) => {
        if (error?.code === 'permission-denied') return 'existing' as const;
        console.error('Subscription save error:', error);
        return 'failed' as const;
      }
    ),
    addToNewsletter(email),
  ]);

  // Before the event, so the welcome email already has the name. Also done for
  // existing subscribers, so signing up again with a name adds it.
  if (firstName) await saveContactName(email, firstName);

  const isNew = saved !== 'existing';
  const [emailed] = await Promise.all([
    isNew && notify ? sendNotificationEmail({ type: 'subscription', data: { email, firstName } }).then((r) => r.success) : false,
    // Starts Tobi's Resend automation (e.g. a welcome email). Only for new
    // subscribers, so signing up twice doesn't send it twice.
    isNew ? sendEvent('newsletter.subscribed', email, { source, ...(firstName ? { firstName } : {}) }) : false,
  ]);

  return { alreadySubscribed: saved === 'existing', ok: saved !== 'failed' || inResend || emailed };
}

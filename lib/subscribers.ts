import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { addToNewsletter, sendEvent, sendNotificationEmail } from '@/lib/emailServices';

export function normalizeEmail(email: unknown) {
  const value = String(email ?? '').trim().toLowerCase();
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value) ? value : '';
}

/**
 * Signs an address up for the newsletter. Each subscriber is stored once, under
 * subscriptions/{email}; the rules only allow creating that document, so a
 * repeat sign-up is refused by Firestore and reported as already subscribed.
 * New subscribers are also added to Resend and, if `notify`, emailed to Tobi.
 */
export async function subscribe(email: string, source: 'newsletter' | 'contact form', notify = true) {
  const [saved, inResend] = await Promise.all([
    setDoc(doc(db, 'subscriptions', email), { email, source, subscribedAt: serverTimestamp(), status: 'active' }).then(
      () => 'new' as const,
      (error) => {
        if (error?.code === 'permission-denied') return 'existing' as const;
        console.error('Subscription save error:', error);
        return 'failed' as const;
      }
    ),
    addToNewsletter(email),
  ]);

  const isNew = saved !== 'existing';
  const [emailed] = await Promise.all([
    isNew && notify ? sendNotificationEmail({ type: 'subscription', data: { email } }).then((r) => r.success) : false,
    // Starts Tobi's Resend automation (e.g. a welcome email). Only for new
    // subscribers, so signing up twice doesn't send it twice.
    isNew ? sendEvent('newsletter.subscribed', email, { source }) : false,
  ]);

  return { alreadySubscribed: saved === 'existing', ok: saved !== 'failed' || inResend || emailed };
}

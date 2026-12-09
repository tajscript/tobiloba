import { NextRequest, NextResponse } from 'next/server';

// Spam protection for the public form endpoints (/api/contact and
// /api/suscribe-newsletter). Every check runs before anything is saved or
// sent, so a rejected submission never reaches Firestore or Resend.
//
// Env vars:
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY – shown to the browser, renders the widget
//   TURNSTILE_SECRET_KEY           – server only, verifies the widget's token
// If the secret isn't set, the Turnstile check is skipped (with a warning in
// the logs) so the forms keep working; the honeypot and rate limit still apply.

/** Name of the hidden field humans never see. Bots that fill every input fill this too. */
export const HONEYPOT_FIELD = 'website';

// ---------------------------------------------------------------------------
// Rate limit: a few submissions per IP per window. Kept in memory, so it is
// per server instance and resets on a new deploy – enough to blunt a bot
// hammering the form, not a hard guarantee.

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function clientIp(request: NextRequest) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

/** Records this request and returns true if the IP is over the limit for this form. */
function isRateLimited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);

  // Stop the map growing forever on a long-lived instance.
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (times.every((at) => now - at >= WINDOW_MS)) hits.delete(k);
  }

  return recent.length > MAX_PER_WINDOW;
}

// ---------------------------------------------------------------------------
// Cloudflare Turnstile

async function verifyTurnstile(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.warn('TURNSTILE_SECRET_KEY is not set: skipping the Turnstile check.');
    return true;
  }
  if (typeof token !== 'string' || !token || token.length > 2048) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip !== 'unknown') body.set('remoteip', ip);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const result = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!result.success) console.warn('Turnstile rejected a submission:', result['error-codes']);
    return result.success === true;
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return false;
  }
}

/**
 * Runs the spam checks for a form submission. Returns a response to send back
 * if the submission should stop here, or null if it may go ahead.
 *
 * `fakeSuccess` is what a real success looks like for this form: a filled-in
 * honeypot gets it, so the bot can't tell it was caught.
 */
export async function guardForm(
  request: NextRequest,
  input: unknown,
  form: 'contact' | 'newsletter',
  fakeSuccess: Record<string, unknown>
): Promise<NextResponse | null> {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const ip = clientIp(request);

  if (isRateLimited(`${form}:${ip}`)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 });
  }

  if (String(body[HONEYPOT_FIELD] ?? '').trim()) {
    console.warn(`Honeypot caught a ${form} submission.`);
    return NextResponse.json(fakeSuccess);
  }

  if (!(await verifyTurnstile(body.turnstileToken, ip))) {
    return NextResponse.json(
      { error: "We couldn't confirm you're not a bot. Please refresh the page and try again." },
      { status: 403 }
    );
  }

  return null;
}

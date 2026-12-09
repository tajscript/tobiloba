import { NextRequest, NextResponse } from 'next/server';
import { guardForm } from '@/lib/formGuard';
import { normalizeEmail, normalizeFirstName, subscribe } from '@/lib/subscribers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Spam checks come first: anything rejected here never reaches Firestore or Resend.
    const blocked = await guardForm(request, body, 'newsletter', {
      success: true,
      alreadySubscribed: false,
      message: 'Successfully subscribed!',
    });
    if (blocked) return blocked;

    const email = normalizeEmail(body.email);
    const firstName = normalizeFirstName(body.firstName);

    if (!firstName) {
      return NextResponse.json({ error: 'Please enter your first name' }, { status: 400 });
    }

    if (!email) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    const { ok, alreadySubscribed } = await subscribe(email, 'newsletter', true, firstName);

    if (!ok) {
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      alreadySubscribed,
      message: alreadySubscribed ? "You're already subscribed." : 'Successfully subscribed!',
    });

  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 });
  }
}

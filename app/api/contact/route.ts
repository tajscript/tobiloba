import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { saveContactName, sendEvent, sendNotificationEmail } from '@/lib/emailServices';
import { guardForm } from '@/lib/formGuard';
import { normalizeEmail, normalizeFirstName, subscribe } from '@/lib/subscribers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Spam checks come first: anything rejected here never reaches Firestore or Resend.
    const blocked = await guardForm(request, body, 'contact', {
      success: true,
      message: 'Message sent successfully!',
      id: null,
    });
    if (blocked) return blocked;

    const { firstName, lastName, email, message, receiveNewsletters } = body;

    if (!firstName || !lastName || !email || !message) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    // Save to Firebase
    const contactData = {
      firstName,
      lastName,
      email,
      message,
      receiveNewsletters,
      submittedAt: serverTimestamp(),
      status: 'new'
    };

    // Save and notify independently: the message has arrived if either one works.
    const [saved, emailed] = await Promise.all([
      addDoc(collection(db, 'contacts'), contactData).then(
        (docRef) => docRef.id,
        (error) => {
          console.error('Contact form save error:', error);
          return null;
        }
      ),
      sendNotificationEmail({
        type: 'contact',
        data: { firstName, lastName, email, message, receiveNewsletters }
      }),
    ]);

    if (!saved && !emailed.success) {
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }

    // Starts Tobi's Resend automation for enquiries (e.g. a "thanks, I'll be in touch" reply).
    const enquirerEmail = normalizeEmail(email);
    if (enquirerEmail) {
      // The automation's "Hi {first_name}" reads the contact's name, so save it first.
      await saveContactName(enquirerEmail, String(firstName), String(lastName));
      await sendEvent('enquiry.submitted', enquirerEmail, {
        firstName,
        lastName,
        message,
        receiveNewsletters: receiveNewsletters === 'yes',
      });
    }

    // Opting in on the contact form makes them a newsletter subscriber. The
    // contact email already tells Tobi, so no separate sign-up email is sent.
    const subscriberEmail = normalizeEmail(email);
    if (receiveNewsletters === 'yes' && subscriberEmail) {
      await subscribe(subscriberEmail, 'contact form', false, normalizeFirstName(firstName));
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Message sent successfully!',
      id: saved 
    });
    
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
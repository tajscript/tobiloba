# Tobi Adetimehin

Next.js site for the artist's portfolio and shop. Content is edited at **`/admin`**: text and artworks are stored in
Firestore (Firebase project `tobitheartist-5bd70`), sign-in is Firebase Auth, and uploaded images go to Cloudinary.

## Editing the site

Go to `/admin` and sign in.

| Section | What it changes |
| --- | --- |
| Home page | Hero image, introduction, featured work |
| About page | Portrait, biography, closing note |
| Artworks | Add/edit/delete art, price, size, sold out, order, which paintings page and whether it is in the shop |
| Paintings pages | Headings of the three paintings pages |
| Site settings | The enquiry button on every artwork (Calendly link or email address), social links (with a show/hide switch for each), site title, description and sharing image |
| Subscribers | Everyone on the newsletter list: download it, remove people, or copy them all to Resend |

Saving publishes immediately.

## One-time setup

1. **Firebase → Authentication** → Sign-in method → enable **Email/Password**. Under Users, add a user for each editor.
2. **Firebase → Firestore** → create a collection `admins` and add a document whose **ID is the user's UID** (any field, e.g. `name`).
   The UID is shown in Authentication → Users, and on `/admin` after signing in with a non-admin account.
3. **Firestore rules**: publish `firestore.rules` with `firebase deploy --only firestore:rules --project tobitheartist-5bd70`
   (or paste the file into Firestore → Rules in the console). Until this is done the contact and newsletter forms cannot save.
4. **Cloudinary**: create a free account and copy the cloud name, API key and API secret from its dashboard into the
   `CLOUDINARY_*` environment variables below (locally in `.env.local`, and in the hosting provider's settings).

The first time an admin signs in, the content that was live before the move from Prismic is copied into Firestore.
Until then the site shows that same content from the defaults in `lib/types.ts`.

## Development

```bash
npm install
npm run dev
```

Environment variables: `RESEND_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and optionally `EMAIL_FROM`
and `EMAIL_TO` for the form notification emails.

## Spam protection

The contact and newsletter forms are protected in `lib/formGuard.ts` (server) and `components/SpamGuard.tsx` (forms).
Before anything is saved or emailed, each submission must pass:

1. A rate limit of 5 submissions per 10 minutes per IP address, per form. It is kept in memory, so it is per server
   instance and resets on deploy.
2. A honeypot: a hidden "website" field. If it is filled in, the submission is dropped but the visitor is told it
   worked, so bots don't learn.
3. Cloudflare Turnstile (managed mode, invisible for most visitors). Create a widget at dash.cloudflare.com →
   Turnstile and set its site key and secret key as the two env vars above. If the secret key is missing, this check
   is skipped and a warning is logged.

## Form emails

Contact messages and newsletter sign-ups are saved in Firestore (`contacts`, `subscriptions`) and emailed to the
addresses in `EMAIL_TO` (comma-separated, default `hello@tobiadetimehin.com`). They are sent from `EMAIL_FROM`
(default `Tobi The Artist <hello@tobiadetimehin.com>`), which must be on a domain verified at resend.com/domains.

Each subscriber is stored once, as `subscriptions/{email}`, and added to the first audience in Resend (or
`RESEND_AUDIENCE_ID`). Newsletters are written and sent from Resend under Broadcasts, which handles unsubscribes.
Ticking "yes" on the contact form also makes someone a subscriber.

The site also sends two custom events to Resend, which start the automations set up under Automations:

| Event | When | Payload |
| --- | --- | --- |
| `newsletter.subscribed` | A new subscriber signs up (from the footer or the contact form) | `source`: `newsletter` or `contact form` |
| `enquiry.submitted` | The contact form is sent | `firstName`, `lastName`, `message`, `receiveNewsletters` (true/false) |

Both are sent for the person's email address, so the automation emails them.

To make another piece of text or image editable, add it to the page's type and defaults in `lib/types.ts`,
list it in `lib/adminSchema.ts`, and render it on the page.

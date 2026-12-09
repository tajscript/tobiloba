import { type Metadata } from "next";

import ArtImage from "@/components/ArtImage";
import NewsletterForm from "@/components/NewsletterForm";
import Paragraphs from "@/components/Paragraphs";
import { getContent } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

// Laid out like /about: the image on one side, the letter on the other.
// The footer hides its own sign-up on this page, since the one below replaces it.
export default async function Page() {
  const newsletter = await getContent("newsletter");

  return (
    <>
      <section className="mx-auto max-w-[1563px] px-5 sm:px-10 lg:px-20 pt-10 pb-20 sm:pb-32 flex flex-col sm:flex-row gap-10 lg:pt-20 sm:gap-5">
        <div className="w-full sm:w-1/2 sm:flex justify-center sm:items-start">
          <p className="sm:hidden mb-2 text-secondary">Newsletter</p>
          <div className="sm:sticky sm:top-10">
            <ArtImage image={newsletter.image} priority sizes="(min-width: 640px) 50vw, 100vw" />
          </div>
        </div>

        <div className="w-full sm:w-1/2 flex flex-col items-start">
          <p className="hidden mb-6 sm:block text-secondary">Newsletter</p>
          {/* max-w in ch keeps lines at a comfortable reading length (~65 characters). */}
          <article className="max-w-[65ch] space-y-5 leading-relaxed sm:leading-loose">
            <Paragraphs text={newsletter.letter} />
            {newsletter.signOff.trim() && (
              <p className="pt-5 italic whitespace-pre-line">{newsletter.signOff.trim()}</p>
            )}
          </article>
        </div>
      </section>

      <section id="subscribe" className="bg-accent px-5 sm:px-10 lg:px-20 py-24 flex flex-col items-center">
        <h2 className="text-2xl font-semibold mb-5">SUBSCRIBE</h2>
        <p className="text-center">
          Sign up with your email to get exclusive access to new artwork, <br className="hidden sm:block" />
          sales, media content, upcoming shows and other updates.
        </p>
        <NewsletterForm className="mt-10 w-full sm:w-auto" />
      </section>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getContent("newsletter"));
}

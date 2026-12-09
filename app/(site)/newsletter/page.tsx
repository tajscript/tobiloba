import { type Metadata } from "next";

import ArtImage from "@/components/ArtImage";
import NewsletterForm from "@/components/NewsletterForm";
import Paragraphs from "@/components/Paragraphs";
import { getContent } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import type { ImageFocus } from "@/lib/types";

// Which part of the image stays in view when it is cropped to 16:9.
const FOCUS_CLASS: Record<ImageFocus, string> = {
  top: "object-top",
  center: "object-center",
  bottom: "object-bottom",
};

// One calm column, like a letter: heading, a wide banner of the painting, the
// letter, then the sign-up as its natural last paragraph. The footer hides its
// own sign-up on this page.
export default async function Page() {
  const newsletter = await getContent("newsletter");
  const focus = FOCUS_CLASS[newsletter.imageFocus] ?? FOCUS_CLASS.center;

  return (
    <section className="px-5 sm:px-10 pt-10 pb-20 sm:pb-32 lg:pt-16">
      {/* max-w in ch keeps lines at a comfortable reading length (~65 characters). */}
      <div className="mx-auto w-full max-w-[65ch]">
        {newsletter.heading.trim() && <h1 className="mb-5 text-xl sm:text-2xl text-secondary">{newsletter.heading}</h1>}

        {newsletter.image?.url && (
          <div className="relative mb-10 aspect-video w-full overflow-hidden">
            <ArtImage
              image={newsletter.image}
              priority
              sizes="(min-width: 768px) 640px, 100vw"
              className={`absolute inset-0 h-full w-full object-cover ${focus}`}
            />
          </div>
        )}

        <article className="space-y-5 leading-relaxed sm:leading-loose">
          <Paragraphs text={newsletter.letter} />
          {newsletter.signOff.trim() && <p className="pt-5 italic whitespace-pre-line">{newsletter.signOff.trim()}</p>}
        </article>

        <div id="subscribe" className="mt-10">
          {newsletter.subscribeHeading.trim() && <p className="font-bold">{newsletter.subscribeHeading}</p>}
          {newsletter.subscribeText.trim() && (
            <p className="mt-2 leading-relaxed whitespace-pre-line">{newsletter.subscribeText.trim()}</p>
          )}
          <NewsletterForm
            align="left"
            className="mt-5"
            firstNamePlaceholder={newsletter.firstNamePlaceholder || undefined}
            emailPlaceholder={newsletter.emailPlaceholder || undefined}
            buttonText={newsletter.buttonText || undefined}
          />
        </div>
      </div>
    </section>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getContent("newsletter"));
}

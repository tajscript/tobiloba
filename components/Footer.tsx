"use client";

import { usePathname } from "next/navigation";
import NewsletterForm from "@/components/NewsletterForm";
import SocialLinks from "@/components/SocialLinks";
import type { SocialLink } from "@/lib/types";

interface FooterSignup {
    heading: string;
    text: string;
    buttonText: string;
}

export default function Footer({ socials, signup }: { socials: SocialLink[]; signup: FooterSignup }) {
    // /newsletter has its own sign-up section, so the footer doesn't repeat it there.
    const showSignUp = usePathname() !== "/newsletter";

    return (
        <footer className="bg-accent text-primary">
            {showSignUp && (
                <div className="px-5 sm:px-10 flex items-center justify-center flex-col py-24 lg:px-20">
                    {signup.heading.trim() && <h3 className="text-2xl font-semibold mb-5">{signup.heading}</h3>}
                    {signup.text.trim() && <p className="text-center max-w-[36rem] whitespace-pre-line">{signup.text.trim()}</p>}

                    <NewsletterForm className="mt-10 w-full sm:w-auto" buttonText={signup.buttonText || "SUBSCRIBE"} />
                </div>
            )}

            <div className="bg-primary w-full flex items-center justify-center flex-col text-background py-10 px-5 sm:px-10 lg:px-20">
                <SocialLinks links={socials} className="flex flex-row gap-5 sm:gap-8 mb-5" iconClassName="w-8 h-8 sm:w-10 sm:h-10" />
                <p className="text-sm sm:text-base text-[#626161]">© {new Date().getFullYear()} Tobi Adetimehin. All rights reserved.</p>
            </div>
        </footer>
    )
}

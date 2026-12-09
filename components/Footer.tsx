"use client";

import { usePathname } from "next/navigation";
import NewsletterForm from "@/components/NewsletterForm";
import SocialLinks from "@/components/SocialLinks";
import type { SocialLink } from "@/lib/types";

export default function Footer({ socials }: { socials: SocialLink[] }) {
    // /newsletter has its own sign-up section, so the footer doesn't repeat it there.
    const showSignUp = usePathname() !== "/newsletter";

    return (
        <footer className="bg-accent text-primary">
            {showSignUp && (
                <div className="px-5 sm:px-10 flex items-center justify-center flex-col py-24 lg:px-20">
                    <h3 className="text-2xl font-semibold mb-5">SUBSCRIBE</h3>
                    <p className="text-center">Sign up with your email to get exclusive access to new artwork, <br className="hidden sm:block" />
                        sales, media content, upcoming shows and other updates. </p>

                    <NewsletterForm className="mt-10 w-full sm:w-auto" />
                </div>
            )}

            <div className="bg-primary w-full flex items-center justify-center flex-col text-background py-10 px-5 sm:px-10 lg:px-20">
                <SocialLinks links={socials} className="flex flex-row gap-5 sm:gap-8 mb-5" iconClassName="w-8 h-8 sm:w-10 sm:h-10" />
                <p className="text-sm sm:text-base text-[#626161]">© {new Date().getFullYear()} Tobi Adetimehin. All rights reserved.</p>
            </div>
        </footer>
    )
}

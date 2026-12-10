'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlignLeft, X, ChevronDown } from 'lucide-react';
import SocialLinks from '@/components/SocialLinks';
import type { SocialLink } from '@/lib/types';
import logoPng from "@/public/asset/logo.png"
import Image from 'next/image';

const PAINTINGS_PATHS = ['/narrative', '/portraits', '/studies'];

export default function Header({ socials }: { socials: SocialLink[] }) {
    // The current page's menu item gets a dusty pink underline.
    const pathname = usePathname();
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
    const paintingsActive = PAINTINGS_PATHS.some(isActive);
    const desktopLink = (href: string) =>
        `duration-500 transition-all ease-in-out underline-offset-8 decoration-2 ${isActive(href) ? 'underline decoration-secondary' : 'hover:underline'}`;
    const mobileLink = (href: string) => (isActive(href) ? 'underline underline-offset-8 decoration-2 decoration-secondary' : '');

    // State for mobile navigation
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    // State for painting dropdown
    const [paintingsDropdownOpen, setPaintingsDropdownOpen] = useState(false);
    const [mobilePaintingsOpen, setMobilePaintingsOpen] = useState(false);

    // Ref for the paintings dropdown element (desktop)
    const paintingsDropdownRef = useRef<HTMLDivElement>(null);

    // Toggle mobile navigation
    const toggleMobileNav = () => {
        setMobileNavOpen(!mobileNavOpen);
        // Close paintings dropdown when toggling mobile nav
        setMobilePaintingsOpen(false);
    };

    // Toggle painting dropdown on mobile
    const toggleMobilePaintings = (e: React.MouseEvent) => {
        e.stopPropagation();
        setMobilePaintingsOpen(!mobilePaintingsOpen);
    };

    // Close mobile nav when clicking on a link
    const handleLinkClick = () => {
        setMobileNavOpen(false);
        setMobilePaintingsOpen(false);
    };

    // Handle click outside to close the desktop dropdown
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (paintingsDropdownRef.current && !paintingsDropdownRef.current.contains(event.target as Node)) {
                setPaintingsDropdownOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <header className="h-20 sm:h-32 max-w-[1536px] mx-auto sm:flex flex-col sm:gap-4 w-full text-primary relative">
            <div className="relative flex justify-center items-center px-5 sm:px-10 lg:px-20 h-full sm:h-auto">
                {/* <div className="hidden text-background sm:block">Login</div> */}
                <button
                    className="sm:hidden absolute left-5 text-primary cursor-pointer"
                    onClick={toggleMobileNav}
                    aria-label="Open navigation menu"
                >
                    <AlignLeft />
                </button>

                <Link href="/" className="w-32 sm:pt-3">
                    <Image src={logoPng} alt=""></Image>
                </Link>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden sm:flex items-center gap-10 mx-auto">
                <Link href="/" className={desktopLink('/')}>HOME</Link>
                <Link href="/about" className={desktopLink('/about')}>ABOUT</Link>

                {/* Desktop Paintings Dropdown */}
                <div
                    className="relative cursor-pointer"
                    onMouseEnter={() => setPaintingsDropdownOpen(true)}
                    onMouseLeave={() => setPaintingsDropdownOpen(false)}
                    ref={paintingsDropdownRef}
                >
                    <div className={`flex items-center gap-1 underline-offset-8 decoration-2 ${paintingsActive ? 'underline decoration-secondary' : ''}`}>
                        PAINTINGS
                        <ChevronDown className="w-4 h-4" />
                    </div>

                    {/* Paintings dropdown content */}
                    {paintingsDropdownOpen && (
                        <div className="absolute bg-white shadow-md py-3 px-4 z-10 min-w-40 flex flex-col gap-2">
                            <Link
                                href="/narrative"
                                className="whitespace-nowrap hover:text-secondary transition-colors"
                            >
                                Narrative paintings
                            </Link>
                            <Link
                                href="/portraits"
                                className="whitespace-nowrap hover:text-secondary transition-colors"
                            >
                                Portraits
                            </Link>
                            <Link
                                href="/studies"
                                className="whitespace-nowrap hover:text-secondary transition-colors"
                            >
                                Studies
                            </Link>
                        </div>
                    )}
                </div>

                <Link href="/shop" className={desktopLink('/shop')}>SHOP</Link>
                <Link href="/newsletter" className={desktopLink('/newsletter')}>NEWSLETTER</Link>
                <Link href="/contact" className={desktopLink('/contact')}>CONTACT</Link>
            </nav>

            {/* Mobile Nav */}
            <nav className={`sm:hidden flex flex-col fixed inset-0 h-screen w-screen bg-primary text-background z-50 overflow-y-auto transition-all duration-300 ${mobileNavOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
                <div className="flex justify-between pt-10 px-5">
                    <button>Login</button>
                    <button
                        onClick={toggleMobileNav}
                        aria-label="Close navigation menu"
                    >
                        <X />
                    </button>
                </div>

                <div className="flex flex-col gap-10 items-center pt-40">
                    <Link href="/" onClick={handleLinkClick} className={mobileLink('/')}>HOME</Link>
                    <Link href="/about" onClick={handleLinkClick} className={mobileLink('/about')}>ABOUT</Link>

                    {/* Mobile Paintings Dropdown */}
                    <div className="flex flex-col items-center">
                        <div
                            className={`flex flex-row items-center cursor-pointer underline-offset-8 decoration-2 ${paintingsActive ? 'underline decoration-secondary' : ''}`}
                            onClick={toggleMobilePaintings}
                        >
                            PAINTINGS <ChevronDown className={`ml-1 transition-transform ${mobilePaintingsOpen ? 'rotate-180' : ''}`} />
                        </div>

                        {mobilePaintingsOpen && (
                            <div className="flex flex-col gap-3 mt-3 items-center">
                                <Link href="/narrative" onClick={handleLinkClick}>Narrative paintings</Link>
                                <Link href="/portraits" onClick={handleLinkClick}>Portraits</Link>
                                <Link href="/studies" onClick={handleLinkClick}>Studies</Link>
                            </div>
                        )}
                    </div>

                    <Link href="/newsletter" onClick={handleLinkClick} className={mobileLink('/newsletter')}>NEWSLETTER</Link>
                    <Link href="/contact" onClick={handleLinkClick} className={mobileLink('/contact')}>CONTACT</Link>
                    <Link href="/shop" onClick={handleLinkClick} className="border border-secondary text-secondary px-8 py-1.5 rounded-full">SHOP</Link>

                    <SocialLinks links={socials} onClick={handleLinkClick} className="flex flex-row gap-5 mt-10" />
                </div>
            </nav>
        </header>
    );
}
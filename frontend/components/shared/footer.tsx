import Link from "next/link";
import { Brand } from "@/components/shared/brand";

type SocialIconProps = { className?: string };

function InstagramIcon({ className }: SocialIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M14 8h3V4h-3c-3.3 0-5 2-5 5v3H6v4h3v8h4v-8h3l1-4h-4V9c0-.7.3-1 1-1Z" />
    </svg>
  );
}

function YoutubeIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M23 12s0-4-.5-5.5c-.3-.8-1-1.4-1.8-1.7C18.5 4 12 4 12 4s-6.5 0-8.7.8c-.8.3-1.5.9-1.8 1.7C1 8 1 12 1 12s0 4 .5 5.5c.3.8 1 1.4 1.8 1.7 2.2.8 8.7.8 8.7.8s6.5 0 8.7-.8c.8-.3 1.5-.9 1.8-1.7.5-1.5.5-5.5.5-5.5ZM10 9l6 3-6 3V9Z"
      />
    </svg>
  );
}

function XIcon({ className }: SocialIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.9 2H22l-6.8 7.8L23.2 22H16l-5.6-7.3L4 22H.9l7.3-8.4L.4 2h7.3l5.1 6.7L18.9 2Zm-1.1 18h1.7L6.1 3.9H4.3L17.8 20Z" />
    </svg>
  );
}

const institutionalLinks = [
  { label: "Cars", href: "#fleet" },
  { label: "Rents", href: "/my-rents" },
  { label: "Web Accessibility", href: "#" },
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
  { label: "Cookie Settings", href: "#" },
];

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com", icon: InstagramIcon },
  { label: "Facebook", href: "https://www.facebook.com", icon: FacebookIcon },
  { label: "YouTube", href: "https://www.youtube.com", icon: YoutubeIcon },
  { label: "X", href: "https://www.x.com", icon: XIcon },
];

export function Footer() {
  return (
    <footer id="contact" className="scroll-mt-24 bg-black px-6 py-8 sm:px-8 lg:px-12 xl:px-16">
      <div className="mx-auto flex w-full max-w-[2400px] flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav aria-label="Legal information">
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {institutionalLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="rounded-sm text-caption text-white transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="mt-6 max-w-2xl text-caption text-white">
            Designed and developed by @ellenmariadev.
          </p>
          <p className="mt-1 text-caption text-white">© 2026. All Rights Reserved.</p>
        </div>

        <div className="flex shrink-0 flex-col gap-4 lg:items-end">
          <Link
            href="/"
            aria-label="ALUCAR home"
            className="self-start rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary lg:self-end"
          >
            <Brand />
          </Link>

          <ul className="flex items-center gap-3" aria-label="Social media">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <Link
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  <Icon className="size-icon-sm" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

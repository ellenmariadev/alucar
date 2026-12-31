"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { UserMenu } from "@/components/auth/user-menu";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";

const navigation = [
  { label: "Cars", href: "/#fleet" },
  { label: "My Rents", href: "/my-rents" },
  { label: "About Us", href: "/#about" },
  { label: "Contact Us", href: "/#contact" },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="relative mx-auto flex h-20 w-full max-w-[1500px] items-center justify-between px-4 sm:h-24 sm:px-8 lg:h-28 lg:px-12 xl:px-16">
        <Link
          href="/"
          aria-label="ALUCAR home"
          className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Brand />
        </Link>

        <nav
          aria-label="Main navigation"
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex xl:gap-10"
        >
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-sm text-small font-medium text-white transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <UserMenu />

          <div className="relative lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="bg-black/20 text-white backdrop-blur-sm hover:bg-black/40"
              aria-label={isMenuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsMenuOpen((current) => !current)}
            >
              {isMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </Button>

            {isMenuOpen ? (
              <nav
                id="mobile-navigation"
                aria-label="Mobile navigation"
                className="absolute right-0 top-full mt-3 flex w-56 flex-col rounded-lg bg-surface/40 p-2 shadow-lg backdrop-blur-md"
              >
                {navigation.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="rounded-md px-4 py-3 text-small font-medium text-white transition-colors hover:bg-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

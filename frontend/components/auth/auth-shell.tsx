"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Brand } from "@/components/shared/brand";
import { cn } from "@/lib/utils";

const slides = [
  {
    title: ["Find the perfect car", "for every destination."],
    description: "Your journey starts here.",
  },
  {
    title: ["Rent smarter.", "Drive better."],
    description: "Book the perfect car whenever and wherever you need it.",
  },
  {
    title: ["Drive your", "own way."],
    description: "Discover cars that fit your plans and your lifestyle.",
  },
];

function highlightPeriods(text: string): ReactNode {
  return text.split(/(\.)/).map((part, index) =>
    part === "." ? (
      <span key={`period-${index}`} className="text-primary">
        .
      </span>
    ) : (
      part
    ),
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setActiveSlide((activeSlide + 1) % slides.length);
    }, 3000);

    return () => window.clearTimeout(timeout);
  }, [activeSlide]);

  return (
    <div className="min-h-svh bg-black sm:p-2.5">
      <main className="relative isolate flex min-h-svh flex-col overflow-hidden bg-black sm:min-h-[calc(100svh-1.25rem)] sm:rounded-xl lg:grid lg:grid-cols-2">
        <div className="absolute inset-0 -z-20">
          <Image
            src="/images/auth-bg.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-black/50" aria-hidden="true" />

        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:justify-start lg:px-10 xl:px-16">
          <section className="flex w-full max-w-[461px] flex-col rounded-xl bg-surface/50 p-5 shadow-[0px_5px_24px_rgba(17,17,17,0.2)] backdrop-blur-[13.5914px] sm:p-8 lg:min-h-[633px] lg:rounded-lg lg:p-12">
            <Link
              href="/"
              aria-label="ALUCAR home"
              className="mb-6 self-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:mb-8 lg:hidden"
            >
              <Brand />
            </Link>
            {children}
          </section>
        </div>

        <aside className="relative hidden flex-col justify-center px-10 lg:flex xl:px-16">
          <Brand />
          <div
            className="mt-6 grid"
            role="region"
            aria-roledescription="carousel"
            aria-label="ALUCAR highlights"
          >
            {slides.map((slide, index) => (
              <div
                key={slide.description}
                className={cn(
                  "col-start-1 row-start-1 transition-all duration-500 ease-in-out motion-reduce:transition-none",
                  activeSlide === index
                    ? "translate-x-0 opacity-100"
                    : "pointer-events-none translate-x-4 opacity-0",
                )}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}`}
                aria-hidden={activeSlide !== index}
              >
                <h2 className="max-w-xl text-h1">
                  {slide.title.map((line) => (
                    <span key={line} className="block">
                      {highlightPeriods(line)}
                    </span>
                  ))}
                </h2>
                <p className="mt-4 text-h4 font-regular text-muted-foreground">
                  {highlightPeriods(slide.description)}
                </p>
              </div>
            ))}
          </div>
          <div
            className="mt-8 flex items-center gap-2"
            role="group"
            aria-label="Choose a highlight"
          >
            {slides.map((slide, index) => (
              <button
                key={slide.description}
                type="button"
                className="flex h-6 items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                onClick={() => setActiveSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-current={activeSlide === index ? "true" : undefined}
              >
                <span
                  className={cn(
                    "h-1 rounded-full transition-all duration-500 motion-reduce:transition-none",
                    activeSlide === index
                      ? "w-12 bg-foreground"
                      : "w-8 bg-white-50 hover:bg-foreground",
                  )}
                />
              </button>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}

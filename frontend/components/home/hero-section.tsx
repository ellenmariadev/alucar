import Image from "next/image";
import Link from "next/link";
import { BrandCarousel } from "@/components/home/brand-carousel";
import { Header } from "@/components/shared/header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HeroSection() {
  return (
    <section
      className="relative flex min-h-svh flex-col overflow-hidden"
      aria-labelledby="hero-title"
    >
      <Image
        src="/images/home-bg.png"
        alt="Black luxury car parked on a city street"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-black/35" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/10 to-black/20"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/45 to-transparent"
        aria-hidden="true"
      />

      <Header />

      <div className="relative z-10 mx-auto mt-auto w-full max-w-[1500px] px-4 pb-6 pt-28 sm:px-8 sm:pb-10 sm:pt-32 lg:px-12 lg:pb-12 xl:px-16">
        <h1
          id="hero-title"
          className="max-w-3xl text-[2rem] font-medium leading-[1.08] text-white sm:text-[2.75rem] lg:text-title"
        >
          The largest luxury cars rental marketplace
        </h1>
        <p className="mt-3 max-w-xl text-small text-white sm:mt-4 sm:text-body">
          Access the best of luxury cars without a heavy price tag.
        </p>
        <Link
          href="#catalog"
          className={cn(
            buttonVariants({ variant: "primary", size: "md" }),
            "mt-6 h-12 w-full max-w-72 font-bold uppercase sm:mt-8 sm:w-72",
          )}
        >
          Reserve now
        </Link>
      </div>

      <BrandCarousel />
    </section>
  );
}

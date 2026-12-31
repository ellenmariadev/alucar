import Image from "next/image";

const brandImage = {
  src: "/images/brands.png",
  width: 2400,
  height: 128,
};

export function BrandCarousel() {
  return (
    <section
      className="group/brands relative z-10 shrink-0 overflow-hidden py-3 sm:py-4 lg:py-5"
      aria-label="Available luxury car brands"
    >
      <div className="flex w-max animate-brand-scroll will-change-transform group-hover/brands:[animation-play-state:paused] motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="w-[75rem] shrink-0 sm:w-[100rem] lg:w-[150rem]"
            aria-hidden={copy === 1}
          >
            <Image
              {...brandImage}
              alt={copy === 0 ? "ALUCAR luxury car brand partners" : ""}
              className="h-auto w-full max-w-none grayscale opacity-60"
              sizes="(min-width: 1024px) 2400px, (min-width: 640px) 1600px, 1200px"
            />
          </div>
        ))}
      </div>
    </section>
  );
}

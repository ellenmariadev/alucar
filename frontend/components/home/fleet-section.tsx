import { CalendarDays, CarFront, CircleCheck, Crown } from "lucide-react";

const statistics = [
  { value: "500+", label: "Luxury vehicles", icon: CarFront },
  { value: "20+", label: "Exclusive brands", icon: Crown },
  { value: "10+", label: "Years of experience", icon: CalendarDays },
  { value: "20k+", label: "Customers", icon: CircleCheck },
];

export function FleetSection() {
  return (
    <section
      id="fleet"
      className="scroll-mt-24 px-4 pb-8 pt-12 sm:px-8 sm:pb-10 sm:pt-20 lg:px-12 lg:pb-12 lg:pt-24 xl:px-16"
      aria-labelledby="fleet-title"
    >
      <div id="about" className="mx-auto w-full max-w-[1500px] scroll-mt-32">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-primary" aria-hidden="true" />
          <p className="text-small font-medium text-white sm:text-body">Explore our fleet</p>
        </div>

        <h2
          id="fleet-title"
          className="mt-6 max-w-2xl text-h2-mobile font-regular text-white sm:mt-8 sm:text-h2"
        >
          The largest fleet of{" "}
          <span className="text-neutral">luxury cars, supercars, sports cars SUVs, and more</span>
        </h2>

        <p className="mt-4 max-w-xl text-caption leading-relaxed text-neutral sm:text-small">
          We have an exceptional limousine service for Business Professionals and VIP visitors.
          Please call us to get information about our luxury limousine fleet. Nothing looks more
          menacing than a hooded limousine. Life is what happens to you while you&apos;re busy
          making other plans.
        </p>

        <dl className="mt-8 grid max-w-xl grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 sm:gap-x-6 sm:gap-y-8">
          {statistics.map(({ value, label, icon: Icon }) => (
            <div key={label}>
              <dt className="sr-only">{label}</dt>
              <dd className="flex items-center gap-2 text-body text-white">
                <Icon className="size-icon-sm shrink-0 text-primary" aria-hidden="true" />
                {value}
              </dd>
              <dd className="mt-1 text-caption text-neutral">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

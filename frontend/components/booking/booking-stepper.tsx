import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface BookingStepperProps {
  currentStep: 1 | 2 | 3;
}

const steps = ["Reservation", "Review", "Payment"];

export function BookingStepper({ currentStep }: BookingStepperProps) {
  return (
    <ol className="grid grid-cols-3" aria-label="Booking progress">
      {steps.map((label, index) => {
        const step = (index + 1) as 1 | 2 | 3;
        const isComplete = step < currentStep;
        const isCurrent = step === currentStep;

        return (
          <li key={label} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 ? (
              <span
                className={cn(
                  "absolute top-4 left-[calc(-50%+1.25rem)] h-px w-[calc(100%-2.5rem)] bg-white-20",
                  (isComplete || isCurrent) && "bg-primary/60",
                )}
                aria-hidden="true"
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-8 items-center justify-center rounded-full border border-white-20 bg-background text-caption font-medium text-neutral",
                isCurrent && "border-primary bg-primary text-primary-foreground",
                isComplete && "border-primary bg-primary/15 text-primary",
              )}
              aria-current={isCurrent ? "step" : undefined}
            >
              {isComplete ? <Check className="size-icon-sm" aria-hidden="true" /> : step}
            </span>
            <span
              className={cn(
                "text-caption text-neutral sm:text-small",
                (isCurrent || isComplete) && "text-white",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

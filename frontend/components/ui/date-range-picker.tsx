"use client";

import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

interface DateRangePickerProps {
  value?: DateRange;
  onChange: (value: DateRange | undefined) => void;
  className?: string;
}

export function DateRangePicker({ value, onChange, className }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Select pickup and return dates"
          className={cn(
            "grid h-12 w-full min-w-0 grid-cols-2 gap-2 rounded-lg border border-white-20 bg-black/20 px-3 py-1.5 text-left transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-14 sm:gap-3 sm:px-4 sm:py-2.5",
            className,
          )}
        >
          <span className="min-w-0">
            <span className="block text-[0.625rem] font-medium uppercase tracking-wide text-neutral">
              Pickup
            </span>
            <span className="mt-1 block truncate text-caption text-white">
              {value?.from ? dateFormatter.format(value.from) : "Select"}
            </span>
          </span>
          <span className="min-w-0 border-l border-white-20 pl-2 text-right sm:pl-3">
            <span className="block text-[0.625rem] font-medium uppercase tracking-wide text-neutral">
              Return
            </span>
            <span className="mt-1 block truncate text-caption text-white">
              {value?.to ? dateFormatter.format(value.to) : "Select"}
            </span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={value}
          onSelect={(range) => {
            onChange(range);
            if (range?.from && range.to) {
              setIsOpen(false);
            }
          }}
          defaultMonth={value?.from ?? today}
          disabled={{ before: today }}
          numberOfMonths={1}
        />
      </PopoverContent>
    </Popover>
  );
}

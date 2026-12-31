"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${hours}:${minutes}`;
});

function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface TimePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TimePicker({ label, value, onChange }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <label
        htmlFor={id}
        className="text-[0.625rem] font-medium uppercase tracking-wider text-neutral"
      >
        {label}
      </label>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            className="flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-white-20 bg-black/20 px-3 text-left text-caption text-white transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-14 sm:px-4"
          >
            {formatTime(value)}
            <ChevronDown className="size-icon-sm text-neutral" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2">
          <div className="max-h-60 overflow-y-auto" role="listbox" aria-label={label}>
            {timeOptions.map((time) => (
              <button
                key={time}
                type="button"
                role="option"
                aria-selected={time === value}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-caption text-white hover:bg-hover",
                  time === value && "bg-primary/10 text-primary",
                )}
                onClick={() => {
                  onChange(time);
                  setIsOpen(false);
                }}
              >
                {formatTime(time)}
                {time === value ? <Check className="size-icon-sm" aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

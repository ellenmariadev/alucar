"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  minDate?: Date;
  hasError?: boolean;
  placeholder?: string;
}

function parseDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DatePicker({
  value,
  onChange,
  minDate,
  hasError,
  placeholder = "Select date",
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedDate = parseDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const earliestDate = minDate ?? today;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-12 w-full items-center justify-between rounded-lg border border-white-20 bg-black/20 px-4 text-left text-small transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
            selectedDate ? "text-white" : "text-neutral",
            hasError && "border-error",
          )}
        >
          {selectedDate ? dateFormatter.format(selectedDate) : placeholder}
          <CalendarDays className="size-icon-sm text-neutral" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            if (date) {
              onChange(toInputDate(date));
              setIsOpen(false);
            }
          }}
          defaultMonth={selectedDate ?? earliestDate}
          disabled={{ before: earliestDate }}
          numberOfMonths={1}
        />
      </PopoverContent>
    </Popover>
  );
}

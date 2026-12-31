"use client";

import { useId, useState } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface LocationComboboxProps {
  locations: string[];
  isLoading: boolean;
  value: string;
  onChange: (value: string) => void;
}

export function LocationCombobox({ locations, isLoading, value, onChange }: LocationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const id = useId();
  const listboxId = `${id}-locations`;
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const filteredLocations = locations.filter((location) =>
    location.toLocaleLowerCase("pt-BR").includes(normalizedQuery),
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <label
        htmlFor={id}
        className="text-[0.625rem] font-medium uppercase tracking-wider text-neutral"
      >
        Location
      </label>
      <Popover
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) {
            setQuery("");
          }
        }}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-controls={listboxId}
            aria-expanded={isOpen}
            className="flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-white-20 bg-black/20 px-3 text-left text-caption transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-14 sm:px-4"
          >
            <span className={cn("min-w-0 flex-1 truncate", value ? "text-white" : "text-neutral")}>
              {value || "Select a city"}
            </span>
            <ChevronsUpDown className="size-icon-sm shrink-0 text-neutral" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a city"
            aria-label="Filter locations"
            leftIcon={<Search />}
            className="h-10 border-white-20 bg-black/20 text-caption"
            autoFocus
          />
          <div
            id={listboxId}
            className="mt-2 max-h-60 overflow-y-auto"
            role="listbox"
            aria-label="Locations"
          >
            {isLoading ? (
              <p className="px-3 py-4 text-center text-caption text-neutral">
                Loading locations...
              </p>
            ) : null}
            {!isLoading && filteredLocations.length === 0 ? (
              <p className="px-3 py-4 text-center text-caption text-neutral">No location found.</p>
            ) : null}
            {!isLoading
              ? filteredLocations.map((location) => (
                  <button
                    key={location}
                    type="button"
                    role="option"
                    aria-selected={location === value}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-caption text-white hover:bg-hover",
                      location === value && "bg-primary/10 text-primary",
                    )}
                    onClick={() => {
                      onChange(location);
                      setIsOpen(false);
                      setQuery("");
                    }}
                  >
                    {location}
                    {location === value ? (
                      <Check className="size-icon-sm" aria-hidden="true" />
                    ) : null}
                  </button>
                ))
              : null}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

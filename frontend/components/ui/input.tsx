"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type InputProps = Omit<React.ComponentProps<"input">, "size"> & {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerClassName?: string;
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    containerClassName,
    type = "text",
    id,
    label,
    error,
    leftIcon,
    rightIcon,
    disabled,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2", containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className={cn(
            "text-small font-medium text-foreground",
            disabled && "text-disabled-foreground",
          )}
        >
          {label}
        </label>
      ) : null}
      <div className="relative flex w-full min-w-0 items-center">
        {leftIcon ? (
          <span
            className="pointer-events-none absolute left-4 flex items-center text-muted [&_svg]:size-icon-md"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type={type}
          data-slot="input"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-input w-full min-w-0 rounded-lg border border-input bg-surface px-4 text-body text-foreground transition-colors outline-none placeholder:text-muted",
            "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:cursor-not-allowed disabled:border-input disabled:bg-disabled disabled:text-disabled-foreground disabled:opacity-100",
            "aria-invalid:border-error aria-invalid:ring-2 aria-invalid:ring-error/40 aria-invalid:focus-visible:ring-error",
            leftIcon && "pl-input-icon",
            rightIcon && "pr-input-icon",
            className,
          )}
          {...props}
        />
        {rightIcon ? (
          <span
            className="pointer-events-none absolute right-4 flex items-center text-muted [&_svg]:size-icon-md"
            aria-hidden="true"
          >
            {rightIcon}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-caption font-medium text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
});

Input.displayName = "Input";

export { Input, type InputProps };

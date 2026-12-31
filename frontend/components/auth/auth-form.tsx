"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthApiError } from "@/lib/services/auth.service";
import { cn } from "@/lib/utils";
import {
  validateAuthForm,
  type AuthField,
  type AuthFormErrors,
  type AuthFormValues,
  type AuthMode,
} from "@/lib/validation/auth";

const initialValues: AuthFormValues = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export function AuthForm({ mode }: { mode: AuthMode }) {
  const isLogin = mode === "login";
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedReturnTo = searchParams.get("returnTo");
  const returnTo =
    requestedReturnTo?.startsWith("/") && !requestedReturnTo.startsWith("//")
      ? requestedReturnTo
      : "/";
  const returnToQuery = returnTo === "/" ? "" : `?returnTo=${encodeURIComponent(returnTo)}`;
  const { login, register: registerAccount, status } = useAuth();
  const [values, setValues] = useState<AuthFormValues>(initialValues);
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(returnTo);
    }
  }, [status, router, returnTo]);

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    const field = event.target.name as AuthField;
    const { value } = event.target;

    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  function handleBlur(field: AuthField): void {
    const fieldErrors = validateAuthForm(values, mode);
    setErrors((current) => ({ ...current, [field]: fieldErrors[field] }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = validateAuthForm(values, mode);

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);

    const email = values.email.trim().toLowerCase();

    try {
      if (isLogin) {
        await login({ email, password: values.password });
      } else {
        await registerAccount({
          name: values.name.trim(),
          email,
          password: values.password,
        });
        setIsSuccess(true);
      }
    } catch (error) {
      if (error instanceof AuthApiError) {
        const apiFieldErrors: AuthFormErrors = {};

        for (const detail of error.details ?? []) {
          const field = detail.field.replace(/^body\./, "");

          if (field === "name" || field === "email" || field === "password") {
            apiFieldErrors[field] = detail.message;
          }
        }

        if (error.status === 409 && !isLogin) {
          apiFieldErrors.email = error.message;
        }

        if (Object.keys(apiFieldErrors).length > 0) {
          setErrors((current) => ({ ...current, ...apiFieldErrors }));
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isLogin && isSuccess) {
    return (
      <div
        className="flex flex-col items-start py-2 sm:py-4 lg:flex-1 lg:justify-center"
        role="status"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CircleCheck className="size-icon-lg" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-h4 font-bold">Account created</h1>
        <p className="mt-2 text-small text-muted-foreground">
          Your account is ready. Sign in to start booking.
        </p>
        <Link
          href={`/login${returnToQuery}`}
          className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-6 w-full")}
        >
          Continue to login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-h4">{isLogin ? "Login" : "Sign Up"}</h1>
      <p className="mt-2 text-small text-foreground">
        {isLogin
          ? "Sign in to access your account and manage your reservations."
          : "Create an account to get started."}
      </p>

      <form
        className="mt-6 flex flex-col gap-3 sm:mt-8 sm:gap-4"
        onSubmit={handleSubmit}
        noValidate
      >
        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-small text-error"
          >
            {formError}
          </div>
        ) : null}

        {!isLogin ? (
          <Input
            id="name"
            name="name"
            aria-label="Name"
            placeholder="Name"
            autoComplete="name"
            value={values.name}
            onChange={handleChange}
            onBlur={() => handleBlur("name")}
            error={errors.name}
            disabled={isSubmitting}
          />
        ) : null}

        <Input
          id="email"
          name="email"
          type="email"
          aria-label="Email"
          placeholder="Email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          onBlur={() => handleBlur("email")}
          error={errors.email}
          disabled={isSubmitting}
        />

        <Input
          id="password"
          name="password"
          type="password"
          aria-label="Password"
          placeholder="Password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          value={values.password}
          onChange={handleChange}
          onBlur={() => handleBlur("password")}
          error={errors.password}
          disabled={isSubmitting}
        />

        {!isLogin ? (
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            aria-label="Confirm Password"
            placeholder="Confirm Password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            onBlur={() => handleBlur("confirmPassword")}
            error={errors.confirmPassword}
            disabled={isSubmitting}
          />
        ) : null}

        <Button type="submit" size="md" className="mt-2 w-full" isLoading={isSubmitting}>
          {isLogin ? "Sign in" : "Signup"}
        </Button>
      </form>

      <div className="mt-6 flex items-center gap-4 lg:mb-8 lg:mt-auto lg:pt-8" aria-hidden="true">
        <span className="h-px flex-1 bg-white-20" />
        <span className="text-small text-foreground">
          {isLogin ? "or" : "Already have an account?"}
        </span>
        <span className="h-px flex-1 bg-white-20" />
      </div>

      <Link
        href={`${isLogin ? "/signup" : "/login"}${returnToQuery}`}
        className={cn(buttonVariants({ variant: "outline", size: "md" }), "w-full")}
      >
        {isLogin ? "Signup" : "Login"}
      </Link>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { forgotPassword } from "@finsaint/core";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@finsaint/core/schemas";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setIsLoading(true);
    try {
      await forgotPassword(data);
    } catch {
      // Always show success per API spec (prevent enumeration)
    } finally {
      setSubmitted(true);
      setIsLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full border border-border flex items-center justify-center">
          <Mail className="w-5 h-5 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-sm font-medium">Check your email</h2>
          <p className="text-xs text-muted-foreground mt-1">
            If an account exists for{" "}
            <span className="font-medium text-foreground">{getValues("email")}</span>
            , you&apos;ll receive a 4-digit reset code shortly.
          </p>
        </div>
        <a
          href={`/reset-password?email=${encodeURIComponent(getValues("email"))}`}
          className={cn(
            "block w-full h-11 rounded-md bg-primary text-primary-foreground text-sm font-medium",
            "text-center leading-[44px] hover:opacity-90 transition-opacity",
          )}
        >
          Enter reset code
        </a>
        <a
          href="/login"
          className="block text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Back to sign in
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-xs font-medium text-foreground">
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
          className={cn(
            "w-full h-11 px-3 text-sm border rounded-md bg-background",
            "focus:outline-none focus:ring-2 focus:ring-ring",
            "placeholder:text-muted-foreground",
            errors.email ? "border-destructive" : "border-border",
          )}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={cn(
          "w-full h-11 rounded-md bg-primary text-primary-foreground text-sm font-medium",
          "transition-opacity hover:opacity-90",
          "disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center justify-center gap-2",
        )}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        Send reset link
      </button>

      <a
        href="/login"
        className="block text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        Back to sign in
      </a>
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Check, X } from "lucide-react";
import { resetPassword } from "@finsaint/core";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@finsaint/core/schemas";
import { cn } from "@/lib/utils";

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "8–15 characters", pass: password.length >= 8 && password.length <= 15 },
    { label: "Uppercase letter", pass: /[A-Z]/.test(password) },
    { label: "Lowercase letter", pass: /[a-z]/.test(password) },
    { label: "Number", pass: /[0-9]/.test(password) },
    { label: "Special character", pass: /[^A-Za-z0-9]/.test(password) },
  ];
  const passed = checks.filter((c) => c.pass).length;
  const barColor =
    passed === 5 ? "bg-green-600" : passed >= 3 ? "bg-yellow-500" : "bg-red-500";

  if (!password) return null;

  return (
    <div className="space-y-2 mt-2">
      <div className="h-1 bg-muted rounded-full overflow-hidden">
        <div
          className={cn("h-full transition-all rounded-full", barColor)}
          style={{ width: `${(passed / 5) * 100}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {checks.map((c) => (
          <span
            key={c.label}
            className={cn(
              "text-[10px] flex items-center gap-1",
              c.pass ? "text-green-600" : "text-muted-foreground",
            )}
          >
            {c.pass ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get("email") ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: prefillEmail },
  });

  const watchedPassword = watch("password") ?? "";

  const onSubmit = async (data: ResetPasswordInput) => {
    setIsLoading(true);
    try {
      await resetPassword(data);
      toast.success("Password reset successfully");
      router.push("/login");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-11 px-3 text-sm border rounded-md bg-background",
      "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
      hasError ? "border-destructive" : "border-border",
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Email address</label>
        <input
          {...register("email")}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className={inputClass(!!errors.email)}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Reset code</label>
        <input
          {...register("otp")}
          type="text"
          inputMode="numeric"
          maxLength={4}
          placeholder="0000"
          autoComplete="one-time-code"
          className={inputClass(!!errors.otp)}
        />
        {errors.otp && (
          <p className="text-xs text-destructive">{errors.otp.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">New password</label>
        <div className="relative">
          <input
            {...register("password")}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="new-password"
            className={cn(inputClass(!!errors.password), "pr-10")}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
        <PasswordStrength password={watchedPassword} />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Confirm password</label>
        <div className="relative">
          <input
            {...register("password_confirmation")}
            type={showConfirm ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="new-password"
            className={cn(inputClass(!!errors.password_confirmation), "pr-10")}
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.password_confirmation && (
          <p className="text-xs text-destructive">
            {errors.password_confirmation.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={cn(
          "w-full h-11 rounded-md bg-primary text-primary-foreground text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center justify-center gap-2",
        )}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        Reset password
      </button>

      <a
        href="/forgot-password"
        className="block text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        Didn&apos;t receive a code?
      </a>
    </form>
  );
}

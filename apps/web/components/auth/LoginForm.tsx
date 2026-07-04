"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { login, send2Fa, verify2Fa } from "@finsaint/core";
import { loginSchema, type LoginInput } from "@finsaint/core/schemas";
import { useAuth } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

type Step = "credentials" | "2fa";
type TwoFaMethod = "email" | "sms" | "whatsapp";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setToken, setTempToken, tempToken } = useAuth();
  const [step, setStep] = useState<Step>("credentials");

  /** Safe relative path to return to after login */
  const redirectTo = (() => {
    const from = searchParams.get("from") ?? "";
    return from.startsWith("/") && !from.startsWith("//") ? from : "/dashboard";
  })();
  const [twoFaMethod, setTwoFaMethod] = useState<TwoFaMethod>("email");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { device_name: "web" },
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    try {
      const res = await login(data);
      if (res.data?.temp_token) {
        setTempToken(res.data.temp_token);
        // Auto-send 2FA via email
        await send2Fa({ method: "email" }, res.data.temp_token);
        setTwoFaMethod("email");
        setStep("2fa");
        toast.success("Verification code sent to your email");
      } else if (res.data?.token) {
        await setToken(res.data.token);
        router.push(redirectTo);
        router.refresh();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Invalid credentials";
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const onVerify2Fa = async () => {
    if (!tempToken || otp.length !== 4) return;
    setIsLoading(true);
    try {
      const res = await verify2Fa({ otp, method: twoFaMethod }, tempToken);
      await setToken(res.data.token);
      router.push(redirectTo);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid code";
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "2fa") {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-medium">Two-factor verification</h2>
          <p className="text-xs text-muted-foreground">
            Enter the 4-digit code sent to your {twoFaMethod}
          </p>
        </div>

        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="0000"
          className={cn(
            "w-full h-11 px-3 text-center text-lg tracking-widest",
            "border border-border rounded-md bg-background",
            "focus:outline-none focus:ring-2 focus:ring-ring",
            "placeholder:text-muted-foreground",
          )}
        />

        <button
          onClick={onVerify2Fa}
          disabled={isLoading || otp.length !== 4}
          className={cn(
            "w-full h-11 rounded-md bg-primary text-primary-foreground text-sm font-medium",
            "transition-opacity hover:opacity-90",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            "flex items-center justify-center gap-2",
          )}
        >
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          Verify
        </button>

        <button
          onClick={() => setStep("credentials")}
          className="w-full text-xs text-muted-foreground hover:text-foreground text-center transition-colors"
        >
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {/* Email / Phone */}
      <div className="space-y-1.5">
        <label htmlFor="login" className="text-xs font-medium text-foreground">
          Email or phone
        </label>
        <input
          id="login"
          type="text"
          autoComplete="username"
          placeholder="you@example.com"
          {...register("login")}
          className={cn(
            "w-full h-11 px-3 text-sm border rounded-md bg-background",
            "focus:outline-none focus:ring-2 focus:ring-ring",
            "placeholder:text-muted-foreground",
            errors.login ? "border-destructive" : "border-border",
          )}
        />
        {errors.login && (
          <p className="text-xs text-destructive">{errors.login.message}</p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="text-xs font-medium text-foreground"
          >
            Password
          </label>
          <a
            href="/forgot-password"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Forgot?
          </a>
        </div>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            {...register("password")}
            className={cn(
              "w-full h-11 px-3 pr-10 text-sm border rounded-md bg-background",
              "focus:outline-none focus:ring-2 focus:ring-ring",
              "placeholder:text-muted-foreground",
              errors.password ? "border-destructive" : "border-border",
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <input type="hidden" {...register("device_name")} />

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
        Sign in
      </button>
    </form>
  );
}

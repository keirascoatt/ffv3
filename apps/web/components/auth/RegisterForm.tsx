"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Check, X, ChevronDown } from "lucide-react";
import {
  sendOtp,
  verifyOtp,
  completeRegistration,
  getSignupCountries,
  getPortalConfig,
} from "@finsaint/core";
import {
  registerStep1Schema,
  otpSchema,
  completeRegistrationSchema,
  type RegisterStep1Input,
  type OtpInput,
  type CompleteRegistrationInput,
} from "@finsaint/core/schemas";
import type { Country } from "@finsaint/core";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

const STEPS = [
  { label: "Account", num: 1 },
  { label: "Verify", num: 2 },
  { label: "Password", num: 3 },
  { label: "Done", num: 4 },
];

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((s, i) => (
        <div key={s.num} className="flex items-center flex-1">
          <div className="flex flex-col items-center gap-1 flex-1">
            <div
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium border transition-colors",
                current > s.num
                  ? "bg-black text-white border-black"
                  : current === s.num
                    ? "border-black text-black"
                    : "border-border text-muted-foreground",
              )}
            >
              {current > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
            </div>
            <span
              className={cn(
                "text-[10px] font-medium",
                current === s.num ? "text-black" : "text-muted-foreground",
              )}
            >
              {s.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              className={cn(
                "h-px flex-1 mx-1 mb-4",
                current > s.num ? "bg-black" : "bg-border",
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "8–15 characters", pass: password.length >= 8 && password.length <= 15 },
    { label: "Uppercase letter", pass: /[A-Z]/.test(password) },
    { label: "Lowercase letter", pass: /[a-z]/.test(password) },
    { label: "Number", pass: /[0-9]/.test(password) },
    { label: "Special character", pass: /[^A-Za-z0-9]/.test(password) },
  ];
  const passed = checks.filter((c) => c.pass).length;
  const strength = passed === 5 ? "Strong" : passed >= 3 ? "Medium" : "Weak";
  const barWidth = `${(passed / 5) * 100}%`;
  const barColor =
    passed === 5
      ? "bg-green-600"
      : passed >= 3
        ? "bg-yellow-500"
        : "bg-red-500";

  return (
    <div className="space-y-2 mt-2">
      <div className="h-1 bg-muted rounded-full overflow-hidden">
        <div
          className={cn("h-full transition-all rounded-full", barColor)}
          style={{ width: barWidth }}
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
            {c.pass ? (
              <Check className="w-3 h-3" />
            ) : (
              <X className="w-3 h-3" />
            )}
            {c.label}
          </span>
        ))}
      </div>
      {password.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Strength: <span className="font-medium text-foreground">{strength}</span>
        </p>
      )}
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [uniqueKey, setUniqueKey] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [mobileEnabled, setMobileEnabled] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [personalEnabled, setPersonalEnabled] = useState(true);
  const [businessEnabled, setBusinessEnabled] = useState(true);
  const [resendCount, setResendCount] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const step1Form = useForm<RegisterStep1Input>({
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { account_type: "personal", method: "email" },
  });

  const step2Form = useForm<OtpInput>({
    resolver: zodResolver(otpSchema),
  });

  const step3Form = useForm<CompleteRegistrationInput>({
    resolver: zodResolver(completeRegistrationSchema),
  });

  const watchedPassword = step3Form.watch("password") ?? "";
  const watchedMethod = step1Form.watch("method");

  // Start 60s cooldown when entering step 2
  useEffect(() => {
    if (step === 2) setResendCooldown(60);
  }, [step]);

  // Countdown tick
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    // Load countries and portal config in parallel
    void Promise.all([
      getSignupCountries().then((res) => setCountries(res.data ?? [])),
      getPortalConfig().then((res) => {
        const mobile = res.data.mobile_enabled ?? false;
        const email = res.data.email_enabled ?? true;
        const personal = res.data.personal_enabled ?? true;
        const business = res.data.business_enabled ?? true;
        setMobileEnabled(mobile);
        setEmailEnabled(email);
        setPersonalEnabled(personal);
        setBusinessEnabled(business);
        // Auto-select only available account type
        if (!personal && business) step1Form.setValue("account_type", "business");
        if (personal && !business) step1Form.setValue("account_type", "personal");
        // Auto-select only available contact method
        if (!email && mobile) step1Form.setValue("method", "whatsapp");
      }),
    ]).catch(() => {});
  }, []);

  const onStep1Submit = async (data: RegisterStep1Input) => {
    setIsLoading(true);
    try {
      // Build request explicitly to satisfy exactOptionalPropertyTypes
      const otpPayload = {
        method: data.method,
        f_name: data.f_name,
        l_name: data.l_name,
        account_type: data.account_type,
        country: data.country,
      } as Parameters<typeof sendOtp>[0];
      if (data.country_code) otpPayload.country_code = data.country_code;
      if (data.method === "email" && data.email) otpPayload.email = data.email;
      if (data.method !== "email" && data.whatsapp_no) otpPayload.whatsapp_no = data.whatsapp_no;
      const res = await sendOtp(otpPayload);
      setUniqueKey(res.data.unique_key);
      setStep(2);
      toast.success("Verification code sent!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCount >= 3 || resendCooldown > 0 || isLoading) return;
    setIsLoading(true);
    try {
      const data = step1Form.getValues();
      const otpPayload = {
        method: data.method,
        f_name: data.f_name,
        l_name: data.l_name,
        account_type: data.account_type,
        country: data.country,
      } as Parameters<typeof sendOtp>[0];
      if (data.country_code) otpPayload.country_code = data.country_code;
      if (data.method === "email" && data.email) otpPayload.email = data.email;
      if (data.method !== "email" && data.whatsapp_no) otpPayload.whatsapp_no = data.whatsapp_no;
      const res = await sendOtp(otpPayload);
      setUniqueKey(res.data.unique_key);
      setResendCount((c) => c + 1);
      setResendCooldown(60);
      toast.success("Verification code resent!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setIsLoading(false);
    }
  };

  const onStep2Submit = async (data: OtpInput) => {
    setIsLoading(true);
    try {
      await verifyOtp({
        unique_key: uniqueKey,
        method: step1Form.getValues("method"),
        otp: data.otp,
      });
      setStep(3);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setIsLoading(false);
    }
  };

  const onStep3Submit = async (data: CompleteRegistrationInput) => {
    setIsLoading(true);
    try {
      await completeRegistration({
        unique_key: uniqueKey,
        password: data.password,
        password_confirmation: data.password_confirmation,
        device_name: "web",
      });
      setStep(4);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-11 px-3 text-sm border rounded-md bg-background",
      "focus:outline-none focus:ring-2 focus:ring-ring",
      "placeholder:text-muted-foreground",
      hasError ? "border-destructive" : "border-border",
    );

  // Step 4: Success
  if (step === 4) {
    return (
      <div className="text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-black flex items-center justify-center">
          <Check className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-base font-semibold">Account created!</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Your account has been created successfully.
          </p>
        </div>
        <button
          onClick={() => router.push("/login")}
          className={cn(
            "w-full h-11 rounded-md bg-primary text-primary-foreground text-sm font-medium",
            "transition-opacity hover:opacity-90",
          )}
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div>
      <StepIndicator current={step} />

      {/* Step 1: Account Details */}
      {step === 1 && (
        <form
          onSubmit={step1Form.handleSubmit(onStep1Submit)}
          className="space-y-4"
          noValidate
        >
          {/* Account type — only show types enabled by portal config */}
          {(personalEnabled || businessEnabled) && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Account type</label>
            <div className={`grid gap-2 ${personalEnabled && businessEnabled ? "grid-cols-2" : "grid-cols-1"}`}>
              {personalEnabled && (
                <button
                  key="personal"
                  type="button"
                  onClick={() => step1Form.setValue("account_type", "personal")}
                  className={cn(
                    "h-10 rounded-md border text-sm font-medium capitalize transition-colors",
                    step1Form.watch("account_type") === "personal"
                      ? "border-black bg-black text-white"
                      : "border-border text-muted-foreground hover:border-black hover:text-black",
                  )}
                >
                  Personal
                </button>
              )}
              {businessEnabled && (
                <button
                  key="business"
                  type="button"
                  onClick={() => step1Form.setValue("account_type", "business")}
                  className={cn(
                    "h-10 rounded-md border text-sm font-medium capitalize transition-colors",
                    step1Form.watch("account_type") === "business"
                      ? "border-black bg-black text-white"
                      : "border-border text-muted-foreground hover:border-black hover:text-black",
                  )}
                >
                  Business
                </button>
              )}
            </div>
          </div>
          )}

          {/* Name */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">First name</label>
              <input
                {...step1Form.register("f_name")}
                placeholder="John"
                className={inputClass(!!step1Form.formState.errors.f_name)}
              />
              {step1Form.formState.errors.f_name && (
                <p className="text-xs text-destructive">
                  {step1Form.formState.errors.f_name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Last name</label>
              <input
                {...step1Form.register("l_name")}
                placeholder="Doe"
                className={inputClass(!!step1Form.formState.errors.l_name)}
              />
              {step1Form.formState.errors.l_name && (
                <p className="text-xs text-destructive">
                  {step1Form.formState.errors.l_name.message}
                </p>
              )}
            </div>
          </div>

          {/* Country */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Country</label>
            <div className="relative">
              <select
                {...step1Form.register("country")}
                className={cn(
                  inputClass(!!step1Form.formState.errors.country),
                  "appearance-none pr-8",
                )}
              >
                <option value="">Select country</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
            {step1Form.formState.errors.country && (
              <p className="text-xs text-destructive">
                {step1Form.formState.errors.country.message}
              </p>
            )}
          </div>

          {/* Contact method — only show what the server enables */}
          {(emailEnabled || mobileEnabled) && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Contact method</label>
              <div className={`grid gap-2 ${emailEnabled && mobileEnabled ? "grid-cols-2" : "grid-cols-1"}`}>
                {emailEnabled && (
                  <button
                    key="email"
                    type="button"
                    onClick={() => step1Form.setValue("method", "email")}
                    className={cn(
                      "h-10 rounded-md border text-sm font-medium transition-colors",
                      step1Form.watch("method") === "email"
                        ? "border-black bg-black text-white"
                        : "border-border text-muted-foreground hover:border-black hover:text-black",
                    )}
                  >
                    Email
                  </button>
                )}
                {mobileEnabled && (
                  <button
                    key="whatsapp"
                    type="button"
                    onClick={() => step1Form.setValue("method", "whatsapp")}
                    className={cn(
                      "h-10 rounded-md border text-sm font-medium transition-colors",
                      step1Form.watch("method") === "whatsapp"
                        ? "border-black bg-black text-white"
                        : "border-border text-muted-foreground hover:border-black hover:text-black",
                    )}
                  >
                    WhatsApp
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Contact value */}
          {watchedMethod === "email" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Email address</label>
              <input
                {...step1Form.register("email")}
                type="email"
                placeholder="you@example.com"
                className={inputClass(!!step1Form.formState.errors.email)}
              />
              {step1Form.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {step1Form.formState.errors.email.message}
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Code</label>
                <input
                  {...step1Form.register("country_code")}
                  placeholder="+1"
                  className={inputClass()}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium">WhatsApp number</label>
                <input
                  {...step1Form.register("whatsapp_no")}
                  type="tel"
                  placeholder="5001234567"
                  className={inputClass(!!step1Form.formState.errors.whatsapp_no)}
                />
              </div>
            </div>
          )}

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
            Continue
          </button>
        </form>
      )}

      {/* Step 2: OTP Verification */}
      {step === 2 && (
        <form
          onSubmit={step2Form.handleSubmit(onStep2Submit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1">
            <h2 className="text-sm font-medium">Verify your {step1Form.getValues("method")}</h2>
            <p className="text-xs text-muted-foreground">
              Enter the 4-digit code we sent to{" "}
              <span className="text-foreground font-medium">
                {step1Form.getValues("method") === "email"
                  ? step1Form.getValues("email")
                  : step1Form.getValues("whatsapp_no")}
              </span>
            </p>
          </div>

          <Controller
            control={step2Form.control}
            name="otp"
            render={({ field }) => (
              <input
                {...field}
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                onChange={(e) =>
                  field.onChange(e.target.value.replace(/\D/g, ""))
                }
                className={cn(
                  "w-full h-14 px-3 text-center text-2xl tracking-widest",
                  "border border-border rounded-md bg-background",
                  "focus:outline-none focus:ring-2 focus:ring-ring",
                  "placeholder:text-muted-foreground",
                  step2Form.formState.errors.otp ? "border-destructive" : "",
                )}
              />
            )}
          />
          {step2Form.formState.errors.otp && (
            <p className="text-xs text-destructive text-center">
              {step2Form.formState.errors.otp.message}
            </p>
          )}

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
            Verify
          </button>

          {resendCount < 3 ? (
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isLoading}
              className={cn(
                "w-full h-9 rounded-md border text-sm font-medium transition-colors",
                "flex items-center justify-center gap-1.5",
                resendCooldown > 0 || isLoading
                  ? "border-border text-muted-foreground cursor-not-allowed opacity-50"
                  : "border-border text-foreground hover:border-black",
              )}
            >
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : resendCount > 0
                  ? `Resend code (${3 - resendCount} left)`
                  : "Resend code"}
            </button>
          ) : (
            <p className="text-xs text-muted-foreground text-center">
              Max attempts reached.{" "}
              <a href="mailto:support@finsaint.com" className="underline hover:text-foreground">
                Contact support
              </a>
            </p>
          )}

          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full text-xs text-muted-foreground hover:text-foreground text-center transition-colors"
          >
            Go back
          </button>
        </form>
      )}

      {/* Step 3: Password Creation */}
      {step === 3 && (
        <form
          onSubmit={step3Form.handleSubmit(onStep3Submit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1">
            <h2 className="text-sm font-medium">Create your password</h2>
            <p className="text-xs text-muted-foreground">
              Choose a strong password for your account.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Password</label>
            <div className="relative">
              <input
                {...step3Form.register("password")}
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="new-password"
                className={cn(
                  inputClass(!!step3Form.formState.errors.password),
                  "pr-10",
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
            {step3Form.formState.errors.password && (
              <p className="text-xs text-destructive">
                {step3Form.formState.errors.password.message}
              </p>
            )}
            <PasswordStrength password={watchedPassword} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Confirm password</label>
            <div className="relative">
              <input
                {...step3Form.register("password_confirmation")}
                type={showConfirm ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="new-password"
                className={cn(
                  inputClass(!!step3Form.formState.errors.password_confirmation),
                  "pr-10",
                )}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {step3Form.formState.errors.password_confirmation && (
              <p className="text-xs text-destructive">
                {step3Form.formState.errors.password_confirmation.message}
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
            Create account
          </button>
        </form>
      )}
    </div>
  );
}

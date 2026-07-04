"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, LogOut } from "lucide-react";
import {
  createApiClient,
  getProfile,
  updateProfile,
  changePassword,
  logout,
} from "@finsaint/core";
import { useToken, useAuth } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  f_name: z.string().min(1, "First name required"),
  l_name: z.string().min(1, "Last name required"),
  email: z.string().email("Invalid email"),
  whatsapp_no: z.string().optional(),
  department: z.string().optional(),
});
type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    new_password: z
      .string()
      .min(8, "Min 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase")
      .regex(/[a-z]/, "Must contain lowercase")
      .regex(/[0-9]/, "Must contain number")
      .regex(/[^A-Za-z0-9]/, "Must contain special character"),
    new_password_confirmation: z.string(),
  })
  .refine((d) => d.new_password === d.new_password_confirmation, {
    message: "Passwords do not match",
    path: ["new_password_confirmation"],
  });
type PasswordFormValues = z.infer<typeof passwordSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputClass = (hasError?: boolean) =>
  cn(
    "w-full h-11 px-3 text-sm border rounded-md bg-background",
    "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
    hasError ? "border-destructive" : "border-border",
  );

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-semibold border-b border-border pb-3 mb-4">
      {children}
    </h2>
  );
}

// ─── Profile Section ──────────────────────────────────────────────────────────

function ProfileSection() {
  const token = useToken();
  const api = createApiClient(token);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: () => getProfile(api),
    enabled: !!token,
  });

  const profile = data?.data;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      f_name: "",
      l_name: "",
      email: "",
      whatsapp_no: "",
      department: "",
    },
  });

  // Populate form once profile data has loaded
  useEffect(() => {
    if (profile) {
      reset({
        f_name: profile.f_name ?? "",
        l_name: profile.l_name ?? "",
        email: profile.email ?? "",
        whatsapp_no: profile.whatsapp_no ?? "",
        department: profile.department ?? "",
      });
    }
  }, [profile, reset]);

  const mutation = useMutation({
    mutationFn: (data: ProfileFormValues) => {
      const payload: Parameters<typeof updateProfile>[1] = {
        f_name: data.f_name,
        l_name: data.l_name,
        email: data.email,
      };
      if (data.whatsapp_no) payload.whatsapp_no = data.whatsapp_no;
      if (data.department) payload.department = data.department;
      return updateProfile(api, payload);
    },
    onSuccess: () => toast.success("Profile updated"),
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Update failed");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3 animate-shimmer">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-11 rounded-md border border-border bg-muted" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-border p-8 text-center space-y-2">
        <p className="text-sm text-muted-foreground">Failed to load profile.</p>
        <button onClick={() => void refetch()} className="text-xs underline text-muted-foreground hover:text-foreground">
          Retry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
      className="space-y-4"
      noValidate
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium">First name</label>
          <input {...register("f_name")} className={inputClass(!!errors.f_name)} />
          {errors.f_name && (
            <p className="text-xs text-destructive">{errors.f_name.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Last name</label>
          <input {...register("l_name")} className={inputClass(!!errors.l_name)} />
          {errors.l_name && (
            <p className="text-xs text-destructive">{errors.l_name.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Email</label>
        <input
          {...register("email")}
          type="email"
          className={inputClass(!!errors.email)}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">WhatsApp number (optional)</label>
        <input
          {...register("whatsapp_no")}
          type="tel"
          placeholder="+1 555 0100"
          className={inputClass()}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Department (optional)</label>
        <input
          {...register("department")}
          placeholder="e.g. Finance"
          className={inputClass()}
        />
      </div>

      <button
        type="submit"
        disabled={mutation.isPending}
        className={cn(
          "h-10 px-5 bg-black text-white rounded-md text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center gap-2",
        )}
      >
        {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Save changes
      </button>
    </form>
  );
}

// ─── Password Section ─────────────────────────────────────────────────────────

function PasswordSection() {
  const token = useToken();
  const api = createApiClient(token);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) });

  const mutation = useMutation({
    mutationFn: (data: PasswordFormValues) => changePassword(api, data),
    onSuccess: () => {
      toast.success("Password changed");
      reset();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    },
  });

  return (
    <form
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <label className="text-xs font-medium">New password</label>
        <input
          {...register("new_password")}
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          className={inputClass(!!errors.new_password)}
        />
        {errors.new_password && (
          <p className="text-xs text-destructive">{errors.new_password.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Confirm new password</label>
        <input
          {...register("new_password_confirmation")}
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          className={inputClass(!!errors.new_password_confirmation)}
        />
        {errors.new_password_confirmation && (
          <p className="text-xs text-destructive">{errors.new_password_confirmation.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={mutation.isPending}
        className={cn(
          "h-10 px-5 bg-black text-white rounded-md text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center gap-2",
        )}
      >
        {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Change password
      </button>
    </form>
  );
}

// ─── Account Section ─────────────────────────────────────────────────────────

function AccountSection() {
  const token = useToken();
  const api = createApiClient(token);
  const { logout: authLogout } = useAuth();

  const { data } = useQuery({
    queryKey: ["profile"],
    queryFn: () => getProfile(api),
    enabled: !!token,
  });

  const profile = data?.data;

  const logoutMutation = useMutation({
    mutationFn: () => logout(token ?? ""),
    onSuccess: () => authLogout(),
    onError: () => authLogout(), // logout locally even if API fails
  });

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border divide-y divide-border">
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-xs text-muted-foreground">Account type</span>
          <span className="text-xs font-medium capitalize">
            {profile?.account_type ?? "—"}
          </span>
        </div>
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-xs text-muted-foreground">Country</span>
          <span className="text-xs font-medium">{profile?.country ?? "—"}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-xs text-muted-foreground">Role</span>
          <span className="text-xs font-medium">{profile?.role ?? "—"}</span>
        </div>
      </div>

      <button
        onClick={() => logoutMutation.mutate()}
        disabled={logoutMutation.isPending}
        className={cn(
          "flex items-center gap-2 h-10 px-4 border border-border rounded-md text-sm font-medium",
          "hover:bg-muted transition-colors text-destructive border-red-200 hover:bg-red-50",
          "disabled:opacity-40 disabled:cursor-not-allowed",
        )}
      >
        {logoutMutation.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <LogOut className="w-4 h-4" />
        )}
        Sign out
      </button>
    </div>
  );
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function SettingsView() {
  return (
    <div className="space-y-10 max-w-xl">
      <section>
        <SectionTitle>Profile</SectionTitle>
        <ProfileSection />
      </section>

      <section>
        <SectionTitle>Password</SectionTitle>
        <PasswordSection />
      </section>

      <section>
        <SectionTitle>Account</SectionTitle>
        <AccountSection />
      </section>
    </div>
  );
}

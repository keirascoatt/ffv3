import { apiFetch } from "../client";
import type {
  SendOtpRequest,
  SendOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
  CheckOtpStatusRequest,
  CheckOtpStatusResponse,
  CompleteRegistrationRequest,
  LoginRequest,
  LoginResponse,
  TwoFaSendRequest,
  TwoFaVerifyRequest,
  AuthTokenResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from "../../types/auth";

// ─── Registration ───────────────────────────────────────────────────────────

export const sendOtp = (body: SendOtpRequest) =>
  apiFetch<SendOtpResponse>("/register/send-otp", { method: "POST", body });

export const verifyOtp = (body: VerifyOtpRequest) =>
  apiFetch<VerifyOtpResponse>("/register/verify-otp", {
    method: "POST",
    body,
  });

export const checkOtpStatus = (body: CheckOtpStatusRequest) =>
  apiFetch<CheckOtpStatusResponse>("/register/check-otp-status", {
    method: "POST",
    body,
  });

export const completeRegistration = (body: CompleteRegistrationRequest) =>
  apiFetch<AuthTokenResponse>("/register/complete", { method: "POST", body });

// ─── Login ──────────────────────────────────────────────────────────────────

export const login = (body: LoginRequest) =>
  apiFetch<LoginResponse>("/login", { method: "POST", body });

export const send2Fa = (body: TwoFaSendRequest, tempToken: string) =>
  apiFetch<{ success: boolean; message: string }>("/login/2fa/send", {
    method: "POST",
    body,
    token: tempToken,
  });

export const verify2Fa = (body: TwoFaVerifyRequest, tempToken: string) =>
  apiFetch<AuthTokenResponse>("/login/2fa/verify-otp", {
    method: "POST",
    body,
    token: tempToken,
  });

// ─── Password ───────────────────────────────────────────────────────────────

/** Always returns 200 regardless of account existence (prevents enumeration) */
export const forgotPassword = (body: ForgotPasswordRequest) =>
  apiFetch<{ success: boolean; message: string }>("/forgot-password", { method: "POST", body });

export const resetPassword = (body: ResetPasswordRequest) =>
  apiFetch<{ success: boolean; message: string }>("/reset-password", { method: "POST", body });

// ─── Session ────────────────────────────────────────────────────────────────

export const logout = (token: string) =>
  apiFetch<{ success: boolean; message: string }>("/logout", { method: "POST", token });

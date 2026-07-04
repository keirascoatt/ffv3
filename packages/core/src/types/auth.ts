export type OtpMethod = "email" | "whatsapp" | "sms";
export type AccountType = "personal" | "business";
export type TwoFaMethod = "email" | "sms" | "whatsapp";

export interface SendOtpRequest {
  method: OtpMethod;
  f_name: string;
  l_name: string;
  email?: string;
  whatsapp_no?: string;
  country_code?: string;
  account_type: AccountType;
  country: string;
}

/** POST /register/send-otp → { success, message, data: { unique_key, method, ... } } */
export interface SendOtpResponse {
  success: boolean;
  message: string;
  data: {
    unique_key: string;
    method: string;
    method_code: number;
    recordId: number;
  };
}

export interface VerifyOtpRequest {
  unique_key: string;
  method: OtpMethod;
  otp: string; // 4 digits
}

/** POST /register/verify-otp → { success, status, message, data: { unique_key } } */
export interface VerifyOtpResponse {
  success: boolean;
  /** "verified" | "invalid" | "expired" */
  status: string;
  message: string;
  data?: { unique_key: string };
}

export interface CheckOtpStatusRequest {
  unique_key: string;
  method: OtpMethod;
}

/** POST /register/check-otp-status → { success, status } */
export interface CheckOtpStatusResponse {
  success: boolean;
  /** "verified" | "invalid" | "expired" | "pending" */
  status: string;
}

export interface CompleteRegistrationRequest {
  unique_key: string;
  password: string; // 8-15 chars: upper + lower + digit + special
  password_confirmation: string;
  device_name: string;
  // Profile fields
  [key: string]: unknown;
}

export interface AuthToken {
  token: string;
  token_type: "Bearer";
  expires_at?: string;
}

export interface AuthTokenResponse {
  success: boolean;
  data: AuthToken;
  message?: string;
}

export interface LoginRequest {
  login: string; // email or phone
  password: string;
  device_name: string;
}

export interface LoginResponse {
  success?: boolean;
  /** "2fa_required" when 2FA is needed; absent on direct login */
  status?: string;
  message?: string;
  data?: {
    // Direct login — no 2FA
    token?: string;
    token_type?: string;
    expires_at?: string;
    // 2FA required — temp session
    temp_token?: string;
    masked_email?: string;
    masked_phone?: string;
    twofa_methods?: string[];
  };
}

export interface TwoFaSendRequest {
  method: TwoFaMethod;
}

export interface TwoFaVerifyRequest {
  otp: string;
  method: TwoFaMethod;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  password: string;
  password_confirmation: string;
}

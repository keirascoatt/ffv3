import type { AccountType } from "./auth";

export interface User {
  id: number;
  f_name: string;
  l_name: string;
  email: string;
  whatsapp_no: string | null;
  account_type: AccountType;
  country: string;
  department: string | null;
  role: string | null;
  kyc_status: string; // comes as string from API e.g. "1", "4.1"
  unique_key?: string;
  twofa_method?: string[];
  personal_info?: Record<string, unknown> | null;
}

export interface Profile {
  id: number;
  f_name: string;
  l_name: string;
  email: string;
  whatsapp_no: string | null;
  department: string | null;
  account_type: AccountType;
  country: string;
  role: string | null;
  last_login_at?: string;
}

export interface UpdateProfileRequest {
  f_name?: string;
  l_name?: string;
  email?: string;
  whatsapp_no?: string;
  department?: string;
}

/** POST /profile/change-password — min 8 chars, must include upper/lower/number/special */
export interface ChangePasswordRequest {
  new_password: string;
  new_password_confirmation: string;
}

export interface PortalConfig {
  account_types: string[];
  features: Record<string, boolean>;
  supported_currencies?: string[];
  min_password_length?: number;
  max_password_length?: number;
  /** Feature flags returned by /config */
  mobile_enabled?: boolean;
  email_enabled?: boolean;
  personal_enabled?: boolean;
  business_enabled?: boolean;
  portal_info_text?: string;
}

export interface Country {
  id: number;
  name: string;
  /** ISO 3166-1 alpha-2 — may not be present on all endpoints */
  code?: string;
  /** Phone/dial code, e.g. "+93" — returned as dial_code by /signup-countries */
  dial_code?: string;
}

export interface IndustryItem {
  id: number;
  name: string;
}

export interface IndustryCategory {
  main_category: string;
  industries: IndustryItem[];
}

export interface KycMethodResponse {
  /** Actual API field is verification_method */
  verification_method: "sumsub" | "manual";
  verification_type?: string;
  country?: string;
  account_type?: string;
  sumsub_level?: string;
}

export interface SwiftCode {
  id: number;
  swift_code: string;
  bank_name: string;
  country: string;
  country_code: string;
  city?: string;
  branch?: string;
}

// KYC status as returned by API (string)
export type KycStatusCode =
  | "0" | "1" | "1.1" | "2"
  | "4.1" | "4.2" | "4.3" | "4.4" | "4.5"
  | "5" | "6";

export const KYC_STATUS_LABELS: Record<string, string> = {
  "0":   "Not Started",
  "1":   "In Progress",
  "1.1": "Additional Info Required",
  "2":   "Pending Approval",
  "4.1": "Approved",
  "4.2": "Rejected",
  "4.3": "Appeal Submitted",
  "4.4": "Appeal Denied",
  "4.5": "Final Rejection",
  "5":   "Pending Activation",
  "6":   "Activated",
};

export type VerificationType =
  | "Passport"
  | "ID Card"
  | "Driving License"
  | "Residence Permit";

/** Actual shape returned by GET /kyc/status */
export interface KycStatus {
  kyc_status: string;
  kyc_status_label: string;
  verification_type: "manual" | "sumsub" | null;
  verification_method: "manual" | "sumsub" | null;
  account_type: string;
  show_activation_popup: boolean;
  application_initiate: boolean;
  additional_info_required: boolean;
  compliance_pending_review: boolean;
  is_approved: boolean;
  retry_rejected: boolean;
  is_appeal_requested: boolean;
  is_appeal_denied: boolean;
  is_final_rejected: boolean;
  activation_required: boolean;
  application_activated: boolean;
  pending_questions: unknown[];
  kyc_record_id: string | null;
  last_completed_step: number;
}

export interface KycSumsubToken {
  access_token: string;
  applicant_id: string;
  external_user_id: string;
  level_name: string;
}

export type KycBusinessStep = {
  success?: boolean;
  step: number;
  last_completed_step: number;
  data: Record<string, unknown>;
};

export interface KycQuestion {
  id: number;
  question: string;
  type: "text" | "select" | "file" | "boolean";
  options?: string[];
  required: boolean;
}

export interface KycAdditionalInfo {
  questions: KycQuestion[];
  deadline?: string;
}

export interface KycAppealRequest {
  customer_explanation: string; // max 2000 chars
  documents?: File[]; // up to 5
}

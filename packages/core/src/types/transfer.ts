export type TransferType = "domestic" | "international" | "internal";
export type SwiftChargeOption = "SHARED" | "OUR" | "BEN";
export type TransferMethodSlug =
  | "swift"
  | "ach"
  | "fps"
  | "rtgs"
  | "fedwire"
  | "fednow"
  | "internal";

export interface CreateTransferRequest {
  beneficiary_id: number | string;
  transfer_amount: string;
  transfer_currency: string;
  /** Method slug, not the numeric portal_transfer_methods id — must match beneficiary account payment method. */
  transfer_method: TransferMethodSlug;
  reason: string;
  source_currency: string;
  request_id: string; // idempotency key (UUID)
  source_amount?: string;
  swift_charge_option?: SwiftChargeOption;
}

export interface TransferDetails {
  id: number;
  transaction_key: string;
  transfer_type: TransferType;
  transfer_method: string;
  send_amount: number;
  fee_amount: number;
  recipient_get_amount: number;
  from_currency: string;
  to_currency: string;
  exchange_rate: number | null;
  recipient_name: string;
  purpose: string;
  reference: string;
  status: number;
  status_label: string;
  transfer_schedule: string;
  monitoring_type: string;
  risk_score: number | null;
  created_at: string;
  estimated_arrival?: string;
}

/** Actual shape of POST /transfers response data — distinct from the list-endpoint item shape. */
export interface CreateTransferResult {
  id: number;
  transaction_key: string;
  status: string;
  beneficiary: {
    id: number;
    name: string;
    entity_type: string;
    payment_method: string;
    account_number: string;
    currency: string;
  };
  transfer_amount: number;
  transfer_currency: string;
  source_currency: string;
  fee: number;
  recipient_gets: number;
  exchange_rate: number | null;
  transfer_method: string;
  reason: string;
  reference: string | null;
  request_id: string;
  swift_charge_option: SwiftChargeOption | null;
  transfer_schedule: string;
  created_at: string;
  monitoring_type: "sumsub" | "manual";
}

export interface CreateTransferResponse {
  success: boolean;
  data: CreateTransferResult;
  message: string;
}

/** GET /transfers → { success, data: { my_transactions: LaravelPaginator } } */
export interface TransferListApiResponse {
  my_transactions: {
    current_page: number;
    data: TransferDetails[];
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

export interface TransferMethod {
  id: number;
  name: string;
  type?: TransferType;
  description?: string;
  status?: number;
  fee?: number;
  global_fee?: number;
  min_amount?: number;
  max_amount?: number;
  countries?: unknown[];
  required_fields?: string[];
  user_specific_fees?: unknown[];
}

export interface TransferMethodsApiResponse {
  success: boolean;
  data: TransferMethod[];
}

/** GET /transfer/options → { success, data: { currencies, schedules, transfer_methods } } */
export interface TransferOptionsApiResponse {
  currencies: string[];
  schedules?: string[];
  transfer_methods: TransferMethod[];
  countries?: Array<{ id: number; name: string; code: string }>;
}

export interface TransferCountryMethodsApiResponse {
  success: boolean;
  data: TransferMethod[];
}

export interface TransferCalculateParams {
  amount: string;
  from_currency: string;
  to_currency: string;
  method_id: string | number;
  type: TransferType;
}

/** Actual fields returned by POST /transfer/calculate */
export interface TransferCalculateApiResponse {
  send_amount: number;
  from_currency: string;
  to_currency: string;
  exchange_rate: number;
  /** Human-readable rate, e.g. "1 USD = 3.6725 AED" */
  rate_label: string;
  fee: number;
  recipient_gets: number;
}

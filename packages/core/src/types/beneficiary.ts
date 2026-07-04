export type BeneficiaryType = "internal" | "domestic" | "international";
export type BeneficiaryEntityType = "individual" | "corporate";

export interface BeneficiaryAccount {
  id: number;
  payment_method: "internal" | "swift" | "ach" | "fps" | "rtgs" | "fedwire" | "fednow";
  currency: string | null;
  account_holder_name: string | null;
  account_number: string | null;
  bank_name: string | null;
  bank_country_id: number | null;
  swift_bic: string | null;
  routing_number: string | null;
  account_type: "checking" | "savings" | null;
  bank_code: string | null;
  fps_id: string | null;
  identifier_type: "fps_id" | "phone" | "email" | null;
  internal_user_id: number | null;
  is_default: boolean;
}

export interface BeneficiaryAddress {
  id: number;
  country: string | null;
  post_code: string | null;
  town: string | null;
  state: string | null;
  street: string | null;
  sub_street: string | null;
  flat_number: string | null;
  building_number: string | null;
  building_name: string | null;
  formatted_address: string | null;
}

export interface BeneficiaryCompanyDetail {
  id: number;
  full_name_en: string | null;
  registration_number: string | null;
  company_type: string | null;
  license_number: string | null;
  lei_code: string | null;
  ceo_first_name: string | null;
  ceo_last_name: string | null;
  ceo_first_name_en: string | null;
  ceo_last_name_en: string | null;
}

export interface Beneficiary {
  id: number;
  type: BeneficiaryType;
  entity_type: BeneficiaryEntityType;
  nickname: string | null;
  first_name: string | null;
  last_name: string | null;
  place_of_birth: string | null;
  dob: string | null;
  company_name: string | null;
  email: string | null;
  phone_country_code: string | null;
  phone: string | null;
  address: BeneficiaryAddress | null;
  company_detail: BeneficiaryCompanyDetail | null;
  accounts: BeneficiaryAccount[];
  created_at: string;
}

/** Display name: nickname, else full name / company name depending on entity type. */
export function getBeneficiaryName(b: Beneficiary): string {
  if (b.nickname) return b.nickname;
  if (b.entity_type === "corporate") return b.company_name ?? "—";
  return [b.first_name, b.last_name].filter(Boolean).join(" ") || "—";
}

/** The account used for transfers: the one flagged default, else the first. */
export function getDefaultAccount(b: Beneficiary): BeneficiaryAccount | undefined {
  return b.accounts.find((a) => a.is_default) ?? b.accounts[0];
}

export interface BeneficiaryPaginationParams {
  page?: number;
  per_page?: number; // 1-50, default 10
}

/** Flat Laravel paginator — matches BeneficiariesPaginatedData in endpoints/beneficiaries.ts */
export interface BeneficiariesListResponse {
  data: Beneficiary[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

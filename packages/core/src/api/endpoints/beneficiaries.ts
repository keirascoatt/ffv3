import type { ApiClient } from "../client";
import type {
  Beneficiary,
  BeneficiaryPaginationParams as PaginationParams,
} from "../../types/beneficiary";

/** Laravel paginator shape for beneficiaries */
export interface BeneficiariesPaginatedData {
  current_page: number;
  data: Beneficiary[];
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/** GET /beneficiaries → { success, data: { current_page, data: [...], ... } } */
export const getBeneficiaries = (api: ApiClient, params?: PaginationParams) =>
  api.get<{ success: boolean; data: BeneficiariesPaginatedData }>(
    "/beneficiaries",
    params as Record<string, string | number | boolean | undefined> | undefined,
  );

export const getBeneficiary = (api: ApiClient, id: string | number) =>
  api.get<{ success: boolean; data: Beneficiary }>(`/beneficiaries/${id}`);

/**
 * Accepts either a FormData (legacy flat/internal-type shape, still used by
 * the mobile app) or a plain JSON-able payload matching AddBeneficiaryRequest
 * on the backend (nested `account` / `company_detail` objects — required for
 * domestic/international types, which the backend does not auto-flatten).
 */
export const createBeneficiary = (
  api: ApiClient,
  payload: FormData | Record<string, unknown>,
) =>
  api.post<{ success: boolean; data: Beneficiary; message: string }>(
    "/beneficiaries",
    payload,
    payload instanceof FormData,
  );

export const deleteBeneficiary = (api: ApiClient, id: string | number) =>
  api.delete<{ success: boolean; message: string }>(`/beneficiaries/${id}`);

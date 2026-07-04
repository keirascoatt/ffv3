import type { ApiClient } from "../client";
import type {
  CreateTransferRequest,
  CreateTransferResponse,
  TransferListApiResponse,
  TransferMethodsApiResponse,
  TransferOptionsApiResponse,
  TransferCountryMethodsApiResponse,
  TransferCalculateParams,
  TransferCalculateApiResponse,
} from "../../types/transfer";

export const createTransfer = (api: ApiClient, body: CreateTransferRequest) =>
  api.post<CreateTransferResponse>("/transfers", body);

/** GET /transfers → { success, data: { my_transactions: { data: [...] } } } */
export const getTransfers = (
  api: ApiClient,
  params?: { page?: number; per_page?: number },
) =>
  api.get<{ success: boolean; data: TransferListApiResponse }>(
    "/transfers",
    params as Record<string, string | number | boolean | undefined> | undefined,
  );

export const getTransferMethods = (
  api: ApiClient,
  type?: "domestic" | "international" | "internal",
) =>
  api.get<TransferMethodsApiResponse>(
    "/transfer/methods",
    type ? { type } : undefined,
  );

/** GET /transfer/options → { success, data: { currencies, transfer_methods, ... } } */
export const getTransferOptions = (
  api: ApiClient,
  type: "domestic" | "international" | "internal",
) =>
  api.get<{ success: boolean; data: TransferOptionsApiResponse }>(
    "/transfer/options",
    { type },
  );

export const getCountryMethods = (
  api: ApiClient,
  country_id: number | string,
) =>
  api.get<TransferCountryMethodsApiResponse>("/transfer/country-methods", {
    country_id,
  });

export const calculateTransferFee = (
  api: ApiClient,
  params: TransferCalculateParams,
) =>
  api.get<{ success: boolean; data: TransferCalculateApiResponse }>(
    "/transfer/calculate",
    params as unknown as Record<string, string | number | boolean | undefined>,
  );

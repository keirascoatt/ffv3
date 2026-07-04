import type { ApiClient } from "../client";
import type {
  BalanceApiResponse,
  TransactionsParams,
  TransactionsApiResponse,
} from "../../types/balance";

/** GET /balance → { success, data: { balances: Record<string, number> } } */
export const getBalance = (api: ApiClient) =>
  api.get<{ success: boolean; data: BalanceApiResponse }>("/balance");

/** GET /transactions → { success, data: { transactions: [...], meta: {...} } } */
export const getTransactions = (api: ApiClient, params: TransactionsParams) =>
  api.get<{ success: boolean; data: TransactionsApiResponse }>(
    "/transactions",
    params as unknown as Record<string, string | number | boolean | undefined>,
  );

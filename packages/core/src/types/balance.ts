/** GET /balance → { success, data: { balances: { "AED": -1500, "CNY": 1250, ... } } } */
export interface BalanceApiResponse {
  balances: Record<string, number>;
}

export interface TransactionsParams {
  currency: string; // required
  from_date?: string;
  to_date?: string;
  per_page?: number;
  page?: number;
}

export type TransactionType = "credit" | "debit";
export type TransactionStatus = "confirmed" | "pending";

/** GET /transactions → items in data.transactions[] (per API docs) */
export interface Transaction {
  srn: number;
  date: string;
  amount: number;
  type: TransactionType;
  currency: string;
  note: string | null;
  long_note: string | null;
  status: TransactionStatus;
  running_balance: number;
  counterparty: string | null;
}

export interface TransactionsMeta {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  currency?: string;
}

/** GET /transactions → { success, data: { transactions: [...], meta: {...} } } */
export interface TransactionsApiResponse {
  transactions: Transaction[];
  meta: TransactionsMeta;
}

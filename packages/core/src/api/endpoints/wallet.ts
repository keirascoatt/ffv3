import type { ApiClient } from "../client";
import type { WalletStatus } from "../../types/wallet";

export const getWalletStatus = (api: ApiClient) =>
  api.get<{ success: boolean; data: WalletStatus }>("/wallet/status");

export const requestWallet = (api: ApiClient) =>
  api.post<{ success: boolean; message: string }>("/wallet/request");

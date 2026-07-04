import { apiFetch } from "../client";
import type {
  PortalConfig,
  Country,
  IndustryCategory,
  KycMethodResponse,
  SwiftCode,
} from "../../types/config";

// All config endpoints are public (no auth required)

export const getPortalConfig = () =>
  apiFetch<{ success: boolean; data: PortalConfig }>("/config");

export const getSignupCountries = () =>
  apiFetch<{ success: boolean; data: Country[] }>("/signup-countries");

export const getIndustries = () =>
  apiFetch<{ success: boolean; data: IndustryCategory[] }>("/industries");

export const getAllCountries = async (): Promise<{ success: boolean; data: Country[] }> => {
  type PagedResponse = { success: boolean; data: { data: Country[]; last_page: number; current_page: number } };
  const pages: Country[][] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const res = await apiFetch<PagedResponse>("/all-countries", { method: "GET", params: { page } });
    pages.push(res.data.data);
    lastPage = res.data.last_page;
    page++;
  } while (page <= lastPage);
  return { success: true, data: pages.flat() };
};

export const getKycMethod = (params: {
  country: string;
  account_type: string;
}) =>
  apiFetch<{ success: boolean; data: KycMethodResponse }>("/kyc-method", {
    method: "GET",
    params,
  });

export const getSwiftCodes = (params?: {
  country_code?: string;
  search?: string;
}) =>
  apiFetch<{ success: boolean; data: { swift_codes: SwiftCode[] } }>("/swift-codes", {
    method: "GET",
    params: params as Record<string, string | number | boolean | undefined> | undefined,
  });

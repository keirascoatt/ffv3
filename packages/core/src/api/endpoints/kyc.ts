import type { ApiClient } from "../client";
import type {
  KycStatus,
  KycSumsubToken,
  KycBusinessStep,
  KycAdditionalInfo,
} from "../../types/kyc";

/** GET /kyc/status — call after every login */
export const getKycStatus = (api: ApiClient) =>
  api.get<{ success: boolean; data: KycStatus }>("/kyc/status");

export const startKyc = (api: ApiClient) =>
  api.post<{ success: boolean; data: KycStatus; message: string }>("/kyc/start");

/** GET /kyc/sumsub/token */
export const getSumsubToken = (api: ApiClient) =>
  api.get<{ success: boolean; data: KycSumsubToken }>("/kyc/sumsub/token");

/** POST /kyc/manual/personal/submit — multipart */
export const submitPersonalKyc = (api: ApiClient, formData: FormData) =>
  api.post<{ success: boolean; message: string }>(
    "/kyc/manual/personal/submit",
    formData,
    true,
  );

/** GET /kyc/manual/business/step?step=N
 *  Actual response: { success, step, last_completed_step, data: {...fields} }
 */
export const getBusinessStep = (api: ApiClient, step: number) =>
  api.get<KycBusinessStep>(
    "/kyc/manual/business/step",
    { step },
  );

/** POST /kyc/manual/business/step — steps 1 & 7 are multipart, rest JSON */
export const saveBusinessStep = (
  api: ApiClient,
  step: number,
  body: FormData | Record<string, unknown>,
) => {
  const isMultipart = body instanceof FormData;
  const payload = isMultipart ? body : { current_step: step, ...body };
  return api.post<{
    success: boolean;
    message: string;
    data: { kyc_id: number; last_completed_step: number; kyc_status: string };
  }>(
    "/kyc/manual/business/step",
    payload,
    isMultipart,
  );
};

/** POST /kyc/manual/business/submit — final submission */
export const submitBusinessKyb = (api: ApiClient) =>
  api.post<{ success: boolean; message: string }>("/kyc/manual/business/submit");

/** GET /kyc/additional-info (status 1.1) */
export const getAdditionalInfo = (api: ApiClient) =>
  api.get<{ success: boolean; data: KycAdditionalInfo }>("/kyc/additional-info");

/** POST /kyc/additional-info/answer — multipart */
export const submitAdditionalInfo = (api: ApiClient, formData: FormData) =>
  api.post<{ success: boolean; message: string }>(
    "/kyc/additional-info/answer",
    formData,
    true,
  );

/** POST /kyc/appeal — multipart (eligible when status 4.2, 4.4, 4.5) */
export const submitKycAppeal = (api: ApiClient, formData: FormData) =>
  api.post<{ success: boolean; message: string }>("/kyc/appeal", formData, true);

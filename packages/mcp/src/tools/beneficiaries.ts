import { z } from "zod";
import { createApiClient, getBeneficiaries } from "@finsaint/core";

export const beneficiaryTools = {
  get_beneficiaries: {
    description:
      "List saved beneficiaries (payees). Returns their type, bank details, and currency.",
    inputSchema: z.object({
      page: z.number().int().positive().optional(),
      per_page: z.number().int().min(1).max(50).optional(),
    }),
    handler: async (
      input: { page?: number; per_page?: number },
      token: string,
    ) => {
      const api = createApiClient(token);
      return getBeneficiaries(api, input);
    },
  },
} as const;

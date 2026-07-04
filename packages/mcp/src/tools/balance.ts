import { z } from "zod";
import { createApiClient, getBalance, getTransactions } from "@finsaint/core";

export const balanceTools = {
  get_balance: {
    description:
      "Get the current multi-currency balance for the authenticated Finsaint user. Returns available, pending, and total amounts per currency.",
    inputSchema: z.object({}).describe("No parameters required"),
    handler: async (_input: unknown, token: string) => {
      const api = createApiClient(token);
      const result = await getBalance(api);
      return result;
    },
  },

  get_transactions: {
    description:
      "Get paginated transaction history for a specific currency. Returns credits, debits, status, counterparty details.",
    inputSchema: z.object({
      currency: z
        .string()
        .min(3)
        .max(3)
        .describe("Currency code e.g. USD, EUR, GBP"),
      from_date: z
        .string()
        .optional()
        .describe("Start date in YYYY-MM-DD format"),
      to_date: z.string().optional().describe("End date in YYYY-MM-DD format"),
      page: z.number().int().positive().optional().describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .optional()
        .describe("Results per page"),
    }),
    handler: async (
      input: {
        currency: string;
        from_date?: string;
        to_date?: string;
        page?: number;
        per_page?: number;
      },
      token: string,
    ) => {
      const api = createApiClient(token);
      return getTransactions(api, input);
    },
  },
} as const;

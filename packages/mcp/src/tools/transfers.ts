import { z } from "zod";
import {
  createApiClient,
  getTransfers,
  getTransferMethods,
  calculateTransferFee,
  createTransfer,
} from "@finsaint/core";
import { randomUUID } from "crypto";

export const transferTools = {
  get_transfers: {
    description: "List recent transfers / payment history.",
    inputSchema: z.object({
      page: z.number().int().positive().optional(),
      per_page: z.number().int().min(1).max(50).optional(),
    }),
    handler: async (
      input: { page?: number; per_page?: number },
      token: string,
    ) => {
      const api = createApiClient(token);
      return getTransfers(api, input);
    },
  },

  get_transfer_methods: {
    description:
      "Get available transfer methods (domestic, international, internal).",
    inputSchema: z.object({
      type: z
        .enum(["domestic", "international", "internal"])
        .optional()
        .describe("Filter by transfer type"),
    }),
    handler: async (
      input: { type?: "domestic" | "international" | "internal" },
      token: string,
    ) => {
      const api = createApiClient(token);
      return getTransferMethods(api, input.type);
    },
  },

  calculate_transfer_fee: {
    description:
      "Calculate the fee, exchange rate, and total cost before making a transfer.",
    inputSchema: z.object({
      amount: z.string().describe("Amount to send"),
      from_currency: z.string().min(3).max(3).describe("Source currency code"),
      to_currency: z
        .string()
        .min(3)
        .max(3)
        .describe("Destination currency code"),
      method_id: z.union([z.string(), z.number()]).describe("Transfer method ID"),
      type: z
        .enum(["domestic", "international", "internal"])
        .describe("Transfer type"),
    }),
    handler: async (
      input: {
        amount: string;
        from_currency: string;
        to_currency: string;
        method_id: string | number;
        type: "domestic" | "international" | "internal";
      },
      token: string,
    ) => {
      const api = createApiClient(token);
      return calculateTransferFee(api, input);
    },
  },

  create_transfer: {
    description:
      "Create a new transfer to a beneficiary. Always calculate_transfer_fee first to confirm details with user.",
    inputSchema: z.object({
      beneficiary_id: z
        .union([z.number(), z.string()])
        .describe("ID of the beneficiary"),
      transfer_amount: z.string().describe("Amount to transfer"),
      transfer_currency: z.string().min(3).max(3),
      transfer_method: z.string().describe("Transfer method code"),
      reason: z.string().max(255).describe("Reason for transfer"),
      source_currency: z.string().min(3).max(3),
      source_amount: z.string().optional(),
      swift_charge_option: z.enum(["SHA", "OUR", "BEN"]).optional(),
    }),
    handler: async (
      input: {
        beneficiary_id: number | string;
        transfer_amount: string;
        transfer_currency: string;
        transfer_method: string;
        reason: string;
        source_currency: string;
        source_amount?: string;
        swift_charge_option?: "SHA" | "OUR" | "BEN";
      },
      token: string,
    ) => {
      const api = createApiClient(token);
      return createTransfer(api, {
        ...input,
        request_id: randomUUID(),
      });
    },
  },
} as const;

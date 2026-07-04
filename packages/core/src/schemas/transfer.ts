import { z } from "zod";

export const createTransferSchema = z.object({
  beneficiary_id: z.union([z.number(), z.string()]),
  transfer_amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format"),
  transfer_currency: z.string().min(3).max(3),
  transfer_method: z.string().min(1, "Transfer method is required"),
  reason: z.string().min(1, "Reason is required").max(255),
  source_currency: z.string().min(3).max(3),
  request_id: z.string().uuid("Invalid request ID"),
  source_amount: z.string().optional(),
  swift_charge_option: z.enum(["SHA", "OUR", "BEN"]).optional(),
});

export type CreateTransferInput = z.infer<typeof createTransferSchema>;

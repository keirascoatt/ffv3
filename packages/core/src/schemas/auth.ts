import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(15, "Password must be at most 15 characters")
  .regex(/[A-Z]/, "Must contain at least one uppercase letter")
  .regex(/[a-z]/, "Must contain at least one lowercase letter")
  .regex(/[0-9]/, "Must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Must contain at least one special character");

export const loginSchema = z.object({
  login: z.string().min(1, "Email or phone is required"),
  password: z.string().min(1, "Password is required"),
  device_name: z.string().default("web"),
});

/** Server enforces letters-and-spaces-only for names */
const nameField = z
  .string()
  .min(1, "Required")
  .regex(/^[A-Za-z\s]+$/, "Letters and spaces only");

export const registerStep1Schema = z.object({
  f_name: nameField,
  l_name: nameField,
  email: z.string().email("Invalid email").optional(),
  whatsapp_no: z.string().optional(),
  country_code: z.string().optional(),
  account_type: z.enum(["personal", "business"]),
  country: z.string().min(1, "Country is required"),
  method: z.enum(["email", "whatsapp", "sms"]),
});

export const otpSchema = z.object({
  otp: z
    .string()
    .length(4, "OTP must be 4 digits")
    .regex(/^\d{4}$/, "OTP must be numeric"),
});

export const completeRegistrationSchema = z
  .object({
    password: passwordSchema,
    password_confirmation: z.string(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email"),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().email("Invalid email"),
    otp: z.string().length(4, "OTP must be 4 digits").regex(/^\d{4}$/, "OTP must be numeric"),
    password: passwordSchema,
    password_confirmation: z.string(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterStep1Input = z.infer<typeof registerStep1Schema>;
export type OtpInput = z.infer<typeof otpSchema>;
export type CompleteRegistrationInput = z.infer<
  typeof completeRegistrationSchema
>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

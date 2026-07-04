"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Users, X } from "lucide-react";
import {
  createApiClient,
  getBeneficiaries,
  createBeneficiary,
  deleteBeneficiary,
  getSwiftCodes,
  getAllCountries,
  getTransferMethods,
  getBeneficiaryName,
  getDefaultAccount,
  ApiError,
} from "@finsaint/core";
import type { Beneficiary, SwiftCode } from "@finsaint/core";
import Link from "next/link";
import { useToken } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

// ─── Schema ───────────────────────────────────────────────────────────────────

/** AddBeneficiaryRequest::withValidator enforces this type/method compatibility
 * as a static rule independent of the backoffice PortalTransferMethodConfig
 * table — the two are not guaranteed to agree, so the live /transfer/methods
 * list must be filtered down to this set or the backend will 422. */
const BENEFICIARY_ALLOWED_METHODS: Record<"domestic" | "international", string[]> = {
  domestic: ["ach", "fps", "fedwire", "fednow", "rtgs"],
  international: ["swift", "rtgs"],
};

const beneficiarySchema = z
  .object({
    type: z.enum(["internal", "domestic", "international"]),
    entity_type: z.enum(["individual", "corporate"]),

    // Internal type only — backend splits `name` into first/last (or maps to
    // company_name) and defaults account.payment_method/lookup_value itself.
    name: z.string().optional(),
    bank_country: z.string().optional(),

    // Shared across all types
    account_number: z.string().optional(),
    iban: z.string().optional(),
    swift_bic: z.string().optional(),
    bank_name: z.string().optional(),
    currency: z.string().optional(),
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    phone: z.string().optional(),

    // Domestic / international — identity
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    place_of_birth: z.string().optional(),
    dob: z.string().optional(),
    company_name: z.string().optional(),
    registration_number: z.string().optional(),

    // Domestic / international — account
    payment_method: z.string().optional(),
    bank_country_id: z.string().optional(),
    routing_number: z.string().optional(),
    account_type: z.string().optional(),
    bank_code: z.string().optional(),
    identifier_type: z.string().optional(),
    fps_id: z.string().optional(),
    account_phone_number: z.string().optional(),
    country_dial_code: z.string().optional(),
    account_email: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const need = (
      cond: boolean,
      field: keyof BeneficiaryFormValues,
      message: string,
    ) => {
      if (cond && !data[field]) {
        ctx.addIssue({ path: [field], code: z.ZodIssueCode.custom, message });
      }
    };

    if (data.type === "internal") {
      need(true, "name", "Name is required");
      return;
    }

    const isIndividual = data.entity_type === "individual";
    need(isIndividual, "first_name", "First name is required");
    need(isIndividual, "last_name", "Last name is required");
    need(isIndividual, "place_of_birth", "Place of birth is required");
    need(isIndividual, "dob", "Date of birth is required");
    need(!isIndividual, "company_name", "Company name is required");
    need(!isIndividual, "registration_number", "Registration number is required");

    need(true, "payment_method", "Payment method is required");
    need(true, "currency", "Currency is required");
    need(
      true,
      data.type === "international" ? "iban" : "account_number",
      data.type === "international" ? "IBAN is required" : "Account number is required",
    );
    need(true, "bank_name", "Bank name is required");
    need(true, "bank_country_id", "Bank country is required");

    const method = data.payment_method;
    need(method === "swift" || method === "rtgs", "swift_bic", "SWIFT/BIC is required");
    need(
      method === "ach" || method === "fedwire" || method === "fednow",
      "routing_number",
      "Routing number is required",
    );
    need(method === "ach", "account_type", "Account type is required");

    if (method === "fps") {
      need(true, "bank_code", "Bank sort code is required");
      need(true, "identifier_type", "Identifier type is required");
      need(data.identifier_type === "fps_id", "fps_id", "FPS ID is required");
      need(data.identifier_type === "phone", "account_phone_number", "Phone number is required");
      need(data.identifier_type === "phone", "country_dial_code", "Country dial code is required");
      need(data.identifier_type === "email", "account_email", "Account email is required");
    }
  });

type BeneficiaryFormValues = z.infer<typeof beneficiarySchema>;

/** Builds the POST /beneficiaries body. Internal stays flat (backend maps it
 * itself); domestic/international must be nested — the backend has no
 * fallback mapping for those types. */
function buildBeneficiaryPayload(data: BeneficiaryFormValues): Record<string, unknown> {
  if (data.type === "internal") {
    const payload: Record<string, string> = { type: data.type, entity_type: data.entity_type };
    if (data.name) payload.name = data.name;
    if (data.account_number) payload.account_number = data.account_number;
    if (data.swift_bic) payload.swift_bic = data.swift_bic;
    if (data.bank_name) payload.bank_name = data.bank_name;
    if (data.bank_country) payload.bank_country = data.bank_country;
    if (data.currency) payload.currency = data.currency;
    if (data.email) payload.email = data.email;
    return payload;
  }

  const isIndividual = data.entity_type === "individual";
  const accountHolderName = isIndividual
    ? `${data.first_name ?? ""} ${data.last_name ?? ""}`.trim()
    : (data.company_name ?? "");

  const account: Record<string, unknown> = {
    payment_method: data.payment_method,
    currency: data.currency,
    account_holder_name: accountHolderName,
    account_number: data.type === "international" ? data.iban : data.account_number,
    bank_name: data.bank_name,
    bank_country_id: data.bank_country_id ? Number(data.bank_country_id) : undefined,
  };

  if (data.payment_method === "swift" || data.payment_method === "rtgs") {
    account.swift_bic = data.swift_bic;
  }
  if (["ach", "fedwire", "fednow"].includes(data.payment_method ?? "")) {
    account.routing_number = data.routing_number;
  }
  if (data.payment_method === "ach") {
    account.account_type = data.account_type;
  }
  if (data.payment_method === "fps") {
    account.bank_code = data.bank_code;
    account.identifier_type = data.identifier_type;
    if (data.identifier_type === "fps_id") account.fps_id = data.fps_id;
    if (data.identifier_type === "phone") {
      account.account_phone_number = data.account_phone_number;
      account.country_dial_code = data.country_dial_code;
    }
    if (data.identifier_type === "email") account.account_email = data.account_email;
  }

  const payload: Record<string, unknown> = {
    type: data.type,
    entity_type: data.entity_type,
    account,
  };
  if (data.email) payload.email = data.email;

  if (isIndividual) {
    payload.first_name = data.first_name;
    payload.last_name = data.last_name;
    payload.place_of_birth = data.place_of_birth;
    payload.dob = data.dob;
  } else {
    payload.company_name = data.company_name;
    payload.company_detail = {
      full_name_en: data.company_name,
      registration_number: data.registration_number,
    };
  }

  return payload;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputClass = (hasError?: boolean) =>
  cn(
    "w-full h-11 px-3 text-sm border rounded-md bg-background",
    "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
    hasError ? "border-destructive" : "border-border",
  );

function TypeBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    internal: "bg-black text-white",
    domestic: "border border-border text-muted-foreground",
    international: "border border-border text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide",
        styles[type] ?? "border border-border text-muted-foreground",
      )}
    >
      {type}
    </span>
  );
}

// ─── Add Beneficiary Modal ────────────────────────────────────────────────────

function AddBeneficiaryModal({ onClose }: { onClose: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [swiftSearch, setSwiftSearch] = useState("");
  const [swiftOpen, setSwiftOpen] = useState(false);

  const { data: swiftData } = useQuery({
    queryKey: ["swift-codes", swiftSearch],
    queryFn: () => getSwiftCodes({ search: swiftSearch }),
    enabled: swiftSearch.length >= 3,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BeneficiaryFormValues>({
    resolver: zodResolver(beneficiarySchema),
    defaultValues: { type: "domestic", entity_type: "individual" },
  });

  const watchedType = watch("type");
  const isInternal = watchedType === "internal";
  const entityType = watch("entity_type");
  const paymentMethod = watch("payment_method");
  const identifierType = watch("identifier_type");

  const { data: countriesData } = useQuery({
    queryKey: ["all-countries"],
    queryFn: getAllCountries,
    enabled: !isInternal,
    staleTime: Infinity,
  });
  const countries = countriesData?.data ?? [];

  // Payment methods are backoffice-configurable (see PortalTransferMethodConfig) —
  // sourced live per type rather than hardcoded, so disabled/added methods stay in sync.
  // Still filtered against BENEFICIARY_ALLOWED_METHODS since that backoffice config
  // and AddBeneficiaryRequest's static type/method rule are independent and can disagree.
  const { data: transferMethodsData, isLoading: methodsLoading } = useQuery({
    queryKey: ["transfer-methods", watchedType],
    queryFn: () => getTransferMethods(api, watchedType as "domestic" | "international"),
    enabled: !isInternal,
  });
  const paymentMethods = (transferMethodsData?.data ?? []).filter((m) =>
    BENEFICIARY_ALLOWED_METHODS[watchedType as "domestic" | "international"]?.includes(
      m.name.toLowerCase(),
    ),
  );

  // Prevent a payment method chosen under one type from silently surviving a
  // type switch (e.g. picking FedNow under Domestic, then switching to
  // International, which doesn't allow it) — cleared on every type change.
  useEffect(() => {
    setValue("payment_method", "");
  }, [watchedType, setValue]);

  const mutation = useMutation({
    mutationFn: (data: BeneficiaryFormValues) => createBeneficiary(api, buildBeneficiaryPayload(data)),
    onSuccess: () => {
      toast.success("Beneficiary added");
      void qc.invalidateQueries({ queryKey: ["beneficiaries"] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to add beneficiary");
    },
  });

  const swiftCodes = swiftData?.data?.swift_codes ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20"
        onClick={onClose}
      />

      {/* Slide-over */}
      <div className="relative h-full w-full max-w-md bg-background border-l border-border shadow-lg overflow-y-auto">
        <div className="sticky top-0 bg-background border-b border-border flex items-center justify-between px-6 py-4 z-10">
          <h2 className="text-sm font-semibold">Add beneficiary</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
          className="p-6 space-y-4"
          noValidate
        >
          {/* Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Type</label>
            <div className="grid grid-cols-3 gap-2">
              {(["internal", "domestic", "international"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setValue("type", t)}
                  className={cn(
                    "h-9 rounded-md border text-xs font-medium capitalize transition-colors",
                    watchedType === t
                      ? "border-black bg-black text-white"
                      : "border-border text-muted-foreground hover:border-black hover:text-black",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Entity type */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Entity type</label>
            <div className="grid grid-cols-2 gap-2">
              {(["individual", "corporate"] as const).map((et) => (
                <button
                  key={et}
                  type="button"
                  onClick={() => setValue("entity_type", et)}
                  className={cn(
                    "h-9 rounded-md border text-xs font-medium capitalize transition-colors",
                    watch("entity_type") === et
                      ? "border-black bg-black text-white"
                      : "border-border text-muted-foreground hover:border-black hover:text-black",
                  )}
                >
                  {et}
                </button>
              ))}
            </div>
          </div>

          {/* Identity */}
          {isInternal ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Full name</label>
              <input
                {...register("name")}
                placeholder="John Doe"
                className={inputClass(!!errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>
          ) : entityType === "individual" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">First name</label>
                  <input
                    {...register("first_name")}
                    placeholder="Keira"
                    className={inputClass(!!errors.first_name)}
                  />
                  {errors.first_name && (
                    <p className="text-xs text-destructive">{errors.first_name.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Last name</label>
                  <input
                    {...register("last_name")}
                    placeholder="Scoatt"
                    className={inputClass(!!errors.last_name)}
                  />
                  {errors.last_name && (
                    <p className="text-xs text-destructive">{errors.last_name.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Place of birth</label>
                <input
                  {...register("place_of_birth")}
                  placeholder="London"
                  className={inputClass(!!errors.place_of_birth)}
                />
                {errors.place_of_birth && (
                  <p className="text-xs text-destructive">{errors.place_of_birth.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Date of birth</label>
                <input
                  type="date"
                  {...register("dob")}
                  className={inputClass(!!errors.dob)}
                />
                {errors.dob && (
                  <p className="text-xs text-destructive">{errors.dob.message}</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Company name</label>
                <input
                  {...register("company_name")}
                  placeholder="Acme Supplies Inc"
                  className={inputClass(!!errors.company_name)}
                />
                {errors.company_name && (
                  <p className="text-xs text-destructive">{errors.company_name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Registration number</label>
                <input
                  {...register("registration_number")}
                  placeholder="EIN-12-3456789"
                  className={inputClass(!!errors.registration_number)}
                />
                {errors.registration_number && (
                  <p className="text-xs text-destructive">{errors.registration_number.message}</p>
                )}
              </div>
            </>
          )}

          {/* Payment method */}
          {!isInternal && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Payment method</label>
              <select
                {...register("payment_method")}
                className={inputClass(!!errors.payment_method)}
                disabled={methodsLoading}
              >
                <option value="">
                  {methodsLoading ? "Loading…" : "Select payment method"}
                </option>
                {paymentMethods.map((m) => (
                  <option key={m.id} value={m.name.toLowerCase()}>
                    {m.name}
                  </option>
                ))}
              </select>
              {errors.payment_method && (
                <p className="text-xs text-destructive">{errors.payment_method.message}</p>
              )}
            </div>
          )}

          {/* Account details */}
          {watchedType === "international" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">IBAN</label>
              <input
                {...register("iban")}
                placeholder="GB29 NWBK 6016 1331 9268 19"
                className={inputClass(!!errors.iban)}
              />
              {errors.iban && (
                <p className="text-xs text-destructive">{errors.iban.message}</p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Account number</label>
              <input
                {...register("account_number")}
                placeholder="000123456789"
                className={inputClass(!!errors.account_number)}
              />
              {errors.account_number && (
                <p className="text-xs text-destructive">{errors.account_number.message}</p>
              )}
            </div>
          )}

          {/* SWIFT/BIC with autocomplete */}
          {(isInternal || paymentMethod === "swift" || paymentMethod === "rtgs") && (
            <div className="space-y-1.5 relative">
              <label className="text-xs font-medium">
                {isInternal ? "SWIFT / BIC (optional)" : "SWIFT / BIC"}
              </label>
              <input
                {...register("swift_bic")}
                placeholder="AAABGB21XXX"
                className={inputClass(!!errors.swift_bic)}
                onChange={(e) => {
                  setValue("swift_bic", e.target.value);
                  setSwiftSearch(e.target.value);
                  setSwiftOpen(true);
                }}
                onBlur={() => setTimeout(() => setSwiftOpen(false), 200)}
              />
              {errors.swift_bic && (
                <p className="text-xs text-destructive">{errors.swift_bic.message}</p>
              )}
              {swiftOpen && swiftCodes.length > 0 && (
                <div className="absolute z-10 w-full top-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-40 overflow-y-auto">
                  {swiftCodes.slice(0, 8).map((s: SwiftCode) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setValue("swift_bic", s.swift_code);
                        setValue("bank_name", s.bank_name);
                        if (isInternal) {
                          setValue("bank_country", s.country_code);
                        } else {
                          const match = countries.find((c) => c.code === s.country_code);
                          if (match) setValue("bank_country_id", String(match.id));
                        }
                        setSwiftOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors"
                    >
                      <span className="font-mono font-medium">{s.swift_code}</span>
                      {" — "}
                      {s.bank_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bank name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">
              {isInternal ? "Bank name (optional)" : "Bank name"}
            </label>
            <input
              {...register("bank_name")}
              placeholder="First National Bank"
              className={inputClass(!!errors.bank_name)}
            />
            {errors.bank_name && (
              <p className="text-xs text-destructive">{errors.bank_name.message}</p>
            )}
          </div>

          {/* Bank country */}
          {isInternal ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Bank country (optional)</label>
              <input
                {...register("bank_country")}
                placeholder="US"
                className={inputClass()}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Bank country</label>
              <select
                {...register("bank_country_id")}
                className={inputClass(!!errors.bank_country_id)}
              >
                <option value="">Select country</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.bank_country_id && (
                <p className="text-xs text-destructive">{errors.bank_country_id.message}</p>
              )}
            </div>
          )}

          {/* Currency */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">
              {isInternal ? "Currency (optional)" : "Currency"}
            </label>
            <input
              {...register("currency")}
              placeholder="USD"
              className={inputClass(!!errors.currency)}
            />
            {errors.currency && (
              <p className="text-xs text-destructive">{errors.currency.message}</p>
            )}
          </div>

          {/* Payment-method-specific fields */}
          {!isInternal && (paymentMethod === "ach" || paymentMethod === "fedwire" || paymentMethod === "fednow") && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Routing number</label>
              <input
                {...register("routing_number")}
                placeholder="021000021"
                className={inputClass(!!errors.routing_number)}
              />
              {errors.routing_number && (
                <p className="text-xs text-destructive">{errors.routing_number.message}</p>
              )}
            </div>
          )}

          {!isInternal && paymentMethod === "ach" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Account type</label>
              <select
                {...register("account_type")}
                className={inputClass(!!errors.account_type)}
              >
                <option value="">Select account type</option>
                <option value="checking">Checking</option>
                <option value="savings">Savings</option>
              </select>
              {errors.account_type && (
                <p className="text-xs text-destructive">{errors.account_type.message}</p>
              )}
            </div>
          )}

          {!isInternal && paymentMethod === "fps" && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Bank sort code</label>
                <input
                  {...register("bank_code")}
                  placeholder="04-00-04"
                  className={inputClass(!!errors.bank_code)}
                />
                {errors.bank_code && (
                  <p className="text-xs text-destructive">{errors.bank_code.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">FPS identifier type</label>
                <select
                  {...register("identifier_type")}
                  className={inputClass(!!errors.identifier_type)}
                >
                  <option value="">Select identifier type</option>
                  <option value="fps_id">FPS ID</option>
                  <option value="phone">Phone</option>
                  <option value="email">Email</option>
                </select>
                {errors.identifier_type && (
                  <p className="text-xs text-destructive">{errors.identifier_type.message}</p>
                )}
              </div>
              {identifierType === "fps_id" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">FPS ID</label>
                  <input
                    {...register("fps_id")}
                    placeholder="123456789"
                    className={inputClass(!!errors.fps_id)}
                  />
                  {errors.fps_id && (
                    <p className="text-xs text-destructive">{errors.fps_id.message}</p>
                  )}
                </div>
              )}
              {identifierType === "phone" && (
                <div className="grid grid-cols-[100px_1fr] gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Dial code</label>
                    <input
                      {...register("country_dial_code")}
                      placeholder="+44"
                      className={inputClass(!!errors.country_dial_code)}
                    />
                    {errors.country_dial_code && (
                      <p className="text-xs text-destructive">{errors.country_dial_code.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Phone number</label>
                    <input
                      {...register("account_phone_number")}
                      placeholder="7911123456"
                      className={inputClass(!!errors.account_phone_number)}
                    />
                    {errors.account_phone_number && (
                      <p className="text-xs text-destructive">{errors.account_phone_number.message}</p>
                    )}
                  </div>
                </div>
              )}
              {identifierType === "email" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Account email</label>
                  <input
                    {...register("account_email")}
                    type="email"
                    placeholder="beneficiary@example.com"
                    className={inputClass(!!errors.account_email)}
                  />
                  {errors.account_email && (
                    <p className="text-xs text-destructive">{errors.account_email.message}</p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Email (optional)</label>
            <input
              {...register("email")}
              type="email"
              placeholder="beneficiary@example.com"
              className={inputClass(!!errors.email)}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className={cn(
                "flex-1 h-11 bg-black text-white rounded-md text-sm font-medium",
                "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
                "flex items-center justify-center gap-2",
              )}
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Add beneficiary
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirm ───────────────────────────────────────────────────────────

function DeleteConfirm({
  beneficiary,
  onCancel,
}: {
  beneficiary: Beneficiary;
  onCancel: () => void;
}) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => deleteBeneficiary(api, beneficiary.id),
    onSuccess: () => {
      toast.success("Beneficiary deleted");
      void qc.invalidateQueries({ queryKey: ["beneficiaries"] });
      onCancel();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/20" onClick={onCancel} />
      <div className="relative bg-background border border-border rounded-lg p-6 w-80 space-y-4">
        <h3 className="text-sm font-semibold">Delete beneficiary?</h3>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{getBeneficiaryName(beneficiary)}</span> will be
          permanently removed.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 h-9 border border-border rounded-md text-sm hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="flex-1 h-9 bg-red-600 text-white rounded-md text-sm font-medium disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            {mutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-16 rounded-lg border border-border animate-shimmer bg-muted" />
      ))}
    </div>
  );
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function BeneficiariesView() {
  const token = useToken();
  const api = createApiClient(token);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<Beneficiary | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["beneficiaries", page],
    queryFn: () => getBeneficiaries(api, { page, per_page: 20 }),
    enabled: !!token,
  });

  const beneficiaries = data?.data?.data ?? [];
  const meta = data?.data;

  return (
    <div className="space-y-4">
      {/* Header actions */}
      <div className="flex items-center justify-end">
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Add beneficiary
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <Skeleton />
      ) : isError ? (
        <div className="rounded-lg border border-border p-8 text-center space-y-2">
          {error instanceof ApiError && error.status === 403 ? (
            <>
              <p className="text-sm text-muted-foreground">
                Complete your identity verification to access beneficiaries.
              </p>
              <Link
                href="/dashboard/kyc"
                className="text-xs underline text-muted-foreground hover:text-foreground transition-colors"
              >
                Complete verification →
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Failed to load beneficiaries.</p>
              <button onClick={() => void refetch()} className="text-xs underline text-muted-foreground hover:text-foreground">
                Retry
              </button>
            </>
          )}
        </div>
      ) : beneficiaries.length === 0 ? (
        <div className="text-center py-16 border border-border rounded-lg">
          <Users className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No beneficiaries yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Add a beneficiary to start sending transfers.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Account / IBAN</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Bank</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Currency</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {beneficiaries.map((b: Beneficiary) => {
                const account = getDefaultAccount(b);
                return (
                  <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-medium">{getBeneficiaryName(b)}</td>
                    <td className="px-4 py-3">
                      <TypeBadge type={b.type} />
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                      {account?.account_number ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {account?.bank_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground uppercase">
                      {account?.currency ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setDeleting(b)}
                        className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={meta.current_page === 1}
              className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              disabled={meta.current_page === meta.last_page}
              className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showAdd && <AddBeneficiaryModal onClose={() => setShowAdd(false)} />}
      {deleting && (
        <DeleteConfirm beneficiary={deleting} onCancel={() => setDeleting(null)} />
      )}
    </div>
  );
}

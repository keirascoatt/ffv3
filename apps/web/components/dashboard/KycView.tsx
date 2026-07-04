"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Check,
} from "lucide-react";
import {
  createApiClient,
  getKycStatus,
  startKyc,
  submitPersonalKyc,
  getAdditionalInfo,
  submitAdditionalInfo,
  submitKycAppeal,
  saveBusinessStep,
  getBusinessStep,
  submitBusinessKyb,
  getIndustries,
  getAllCountries,
} from "@finsaint/core";
import type { KycStatus, KycQuestion, KycAdditionalInfo } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputClass = (hasError?: boolean) =>
  cn(
    "w-full h-11 px-3 text-sm border rounded-md bg-background",
    "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
    hasError ? "border-destructive" : "border-border",
  );

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function KycSkeleton() {
  return (
    <div className="space-y-4 animate-shimmer max-w-lg">
      <div className="h-6 w-48 bg-muted rounded" />
      <div className="h-24 w-full bg-muted rounded-lg" />
      <div className="h-11 w-36 bg-muted rounded-md" />
    </div>
  );
}

// ─── File Upload ──────────────────────────────────────────────────────────────

function FileUpload({
  label,
  onChange,
  required,
  fileName,
}: {
  label: string;
  onChange: (file: File | undefined) => void;
  required?: boolean;
  fileName?: string | undefined;
}) {
  const [name, setName] = useState<string | null>(fileName ?? null);
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-xs font-medium">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
      )}
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className={cn(
          "w-full h-14 border border-dashed rounded-lg flex items-center justify-center gap-2 text-sm transition-colors",
          name
            ? "border-green-500 text-green-700 hover:border-green-600"
            : "border-border text-muted-foreground hover:border-black hover:text-black",
        )}
      >
        <UploadCloud className="w-4 h-4" />
        {name ?? "Click to upload"}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          setName(f?.name ?? null);
          onChange(f);
        }}
      />
    </div>
  );
}

// ─── Additional Info (Status 1.1) ─────────────────────────────────────────────

function AdditionalInfoForm({ onDone }: { onDone: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [files, setFiles] = useState<Record<number, File>>({});
  const [answers, setAnswers] = useState<Record<number, string | boolean>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["kyc-additional"],
    queryFn: () => getAdditionalInfo(api),
    enabled: !!token,
  });

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      Object.entries(answers).forEach(([id, val]) => {
        fd.append(`answers[${id}]`, String(val));
      });
      Object.entries(files).forEach(([id, file]) => {
        fd.append(`files[${id}]`, file);
      });
      return submitAdditionalInfo(api, fd);
    },
    onSuccess: () => {
      toast.success("Answers submitted");
      void qc.invalidateQueries({ queryKey: ["kyc-status"] });
      onDone();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    },
  });

  if (isLoading) return <KycSkeleton />;

  const info = data?.data as KycAdditionalInfo | undefined;
  const questions = info?.questions ?? [];

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h2 className="text-sm font-semibold">Additional information required</h2>
        {info?.deadline && (
          <p className="text-xs text-muted-foreground mt-1">
            Please respond by {new Date(info.deadline).toLocaleDateString()}
          </p>
        )}
      </div>

      <div className="space-y-4">
        {questions.map((q: KycQuestion) => (
          <div key={q.id} className="space-y-1.5">
            <label className="text-xs font-medium">
              {q.question} {q.required && <span className="text-destructive">*</span>}
            </label>

            {q.type === "text" && (
              <input
                className={inputClass()}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                }
              />
            )}

            {q.type === "select" && q.options && (
              <select
                className={cn(inputClass(), "appearance-none")}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                }
              >
                <option value="">Select...</option>
                {q.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            )}

            {q.type === "boolean" && (
              <div className="flex gap-2">
                {(["Yes", "No"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((a) => ({ ...a, [q.id]: opt === "Yes" }))
                    }
                    className={cn(
                      "flex-1 h-9 rounded-md border text-xs font-medium transition-colors",
                      answers[q.id] === (opt === "Yes")
                        ? "bg-black border-black text-white"
                        : "border-border text-muted-foreground hover:border-black hover:text-black",
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {q.type === "file" && (
              <FileUpload
                label=""
                required={q.required}
                onChange={(f) => {
                  if (f) setFiles((prev) => ({ ...prev, [q.id]: f }));
                }}
              />
            )}
          </div>
        ))}
      </div>

      <button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className={cn(
          "h-11 px-6 bg-black text-white rounded-md text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center gap-2",
        )}
      >
        {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Submit answers
      </button>
    </div>
  );
}

// ─── Appeal Form ──────────────────────────────────────────────────────────────

function AppealForm({ onDone }: { onDone: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [explanation, setExplanation] = useState("");
  const [docs, setDocs] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("customer_explanation", explanation);
      docs.forEach((d, i) => fd.append(`documents[${i}]`, d));
      return submitKycAppeal(api, fd);
    },
    onSuccess: () => {
      toast.success("Appeal submitted");
      void qc.invalidateQueries({ queryKey: ["kyc-status"] });
      onDone();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Appeal failed");
    },
  });

  return (
    <div className="space-y-4 max-w-lg">
      <div>
        <h3 className="text-sm font-semibold">Submit Appeal</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Explain why you believe the decision should be reviewed.
        </p>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Explanation</label>
        <textarea
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="Explain your situation..."
          className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none placeholder:text-muted-foreground"
        />
        <p className="text-[10px] text-muted-foreground text-right">
          {explanation.length}/2000
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Supporting documents (up to 5)</label>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={docs.length >= 5}
          className="w-full h-14 border border-dashed border-border rounded-lg flex items-center justify-center gap-2 text-sm text-muted-foreground hover:border-black hover:text-black transition-colors disabled:opacity-40"
        >
          <UploadCloud className="w-4 h-4" />
          {docs.length === 0 ? "Add documents" : `${docs.length} file(s) selected`}
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => {
            const newFiles = Array.from(e.target.files ?? []);
            setDocs((prev) => [...prev, ...newFiles].slice(0, 5));
          }}
        />
        {docs.length > 0 && (
          <ul className="space-y-1">
            {docs.map((d, i) => (
              <li key={i} className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{d.name}</span>
                <button
                  onClick={() => setDocs((prev) => prev.filter((_, j) => j !== i))}
                  className="hover:text-foreground ml-2"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || !explanation.trim()}
        className={cn(
          "h-11 px-6 bg-black text-white rounded-md text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center gap-2",
        )}
      >
        {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Submit appeal
      </button>
    </div>
  );
}

// ─── Manual Personal KYC ─────────────────────────────────────────────────────

const personalKycSchema = z.object({
  dob: z.string().min(1, "Date of birth is required"),
  address: z.string().min(5, "Address is required"),
  verification_type: z.enum(["Passport", "ID Card", "Driving License", "Residence Permit"]),
});
type PersonalKycValues = z.infer<typeof personalKycSchema>;

function PersonalKycForm({ onDone }: { onDone: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [frontDoc, setFrontDoc] = useState<File | undefined>();
  const [backDoc, setBackDoc] = useState<File | undefined>();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PersonalKycValues>({
    resolver: zodResolver(personalKycSchema),
    defaultValues: { verification_type: "Passport" },
  });

  const mutation = useMutation({
    mutationFn: (data: PersonalKycValues) => {
      if (!frontDoc) throw new Error("Front document is required");
      const fd = new FormData();
      fd.append("dob", data.dob);
      fd.append("address", data.address);
      fd.append("verification_type", data.verification_type);
      fd.append("document_front", frontDoc);
      if (backDoc) fd.append("document_back", backDoc);
      return submitPersonalKyc(api, fd);
    },
    onSuccess: () => {
      toast.success("KYC submitted for review");
      void qc.invalidateQueries({ queryKey: ["kyc-status"] });
      onDone();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    },
  });

  return (
    <form
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
      className="space-y-4 max-w-lg"
      noValidate
    >
      <h3 className="text-sm font-semibold">Personal Identity Verification</h3>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Date of birth</label>
        <input
          {...register("dob")}
          type="date"
          className={inputClass(!!errors.dob)}
        />
        {errors.dob && <p className="text-xs text-destructive">{errors.dob.message}</p>}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Residential address</label>
        <input
          {...register("address")}
          placeholder="123 Main St, City, Country"
          className={inputClass(!!errors.address)}
        />
        {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Document type</label>
        <select
          {...register("verification_type")}
          className={cn(inputClass(), "appearance-none")}
        >
          <option value="Passport">Passport</option>
          <option value="ID Card">ID Card</option>
          <option value="Driving License">Driving License</option>
          <option value="Residence Permit">Residence Permit</option>
        </select>
      </div>

      <FileUpload
        label="Document front"
        required
        onChange={setFrontDoc}
      />
      <FileUpload
        label="Document back (if applicable)"
        onChange={setBackDoc}
      />

      <button
        type="submit"
        disabled={mutation.isPending || !frontDoc}
        className={cn(
          "h-11 px-6 bg-black text-white rounded-md text-sm font-medium",
          "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
          "flex items-center gap-2",
        )}
      >
        {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Submit verification
      </button>
    </form>
  );
}

// ─── Business KYB Wizard ──────────────────────────────────────────────────────

function BusinessKybWizard({
  onDone,
  lastCompletedStep = 0,
}: {
  onDone: () => void;
  lastCompletedStep?: number;
}) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const totalSteps = 9;

  // Resume from where the user left off
  const [step, setStep] = useState(() => Math.min(lastCompletedStep + 1, totalSteps));

  const [stepData, setStepData] = useState<Record<number, Record<string, unknown>>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  // step 9: primary owner details (flat API format)
  const [owner9, setOwner9] = useState<{
    owner_id: number | null;
    first_name: string;
    last_name: string;
    has_residental_id: "yes" | "no";
    dob: string;
    nationality: number | null;
    id_issuance_country: number | null;
    id_type: string;
    residental_country_id: number | null;
    residental_address1: string;
    residental_city: string;
    residental_state: string;
    residental_postal_code: string;
  }>({
    owner_id: null, first_name: "", last_name: "", has_residental_id: "no",
    dob: "", nationality: null, id_issuance_country: null, id_type: "passport",
    residental_country_id: null, residental_address1: "", residental_city: "",
    residental_state: "", residental_postal_code: "",
  });
  // step 7: UBO/individual list
  const [individuals, setIndividuals] = useState<Array<{
    first_name: string;
    last_name: string;
    role: "1" | "2" | "3";
    middle_name?: string;
    document?: File;
  }>>([]);
  const [holdsOnBehalf, setHoldsOnBehalf] = useState<boolean>(false);
  // Pre-populate saved dots from API-reported progress
  const [savedSteps, setSavedSteps] = useState<Set<number>>(
    () => new Set(Array.from({ length: lastCompletedStep }, (_, i) => i + 1)),
  );
  const [incompleteSteps, setIncompleteSteps] = useState<number[]>([]);

  const { data: industriesData } = useQuery({
    queryKey: ["industries"],
    queryFn: () => getIndustries(),
  });

  const { data: currentStepData } = useQuery({
    queryKey: ["kyb-step", step],
    queryFn: () => getBusinessStep(api, step),
    enabled: !!token,
  });

  // Step 7 individuals needed for steps 8 (app_identify) and 9 (owner_id)
  const { data: step7QueryData } = useQuery({
    queryKey: ["kyb-step", 7],
    queryFn: () => getBusinessStep(api, 7),
    enabled: !!token && (step === 8 || step === 9),
  });
  const savedIndividuals = ((step7QueryData?.data ?? {}) as {
    individuals?: Array<{ id: number; first_name: string; last_name: string }>;
  }).individuals ?? [];

  const { data: countriesData } = useQuery({
    queryKey: ["all-countries"],
    queryFn: () => getAllCountries(),
    enabled: !!token && step === 9,
  });
  const countries = countriesData?.data ?? [];

  // Mark step as saved if API reports it completed
  const stepCompleted = (currentStepData?.last_completed_step ?? 0) >= step;
  useEffect(() => {
    if (stepCompleted) setSavedSteps((prev) => new Set([...prev, step]));
  }, [stepCompleted, step]);

  // Pre-populate state from API response after a refresh
  useEffect(() => {
    const apiStep = currentStepData?.step;
    const apiData = currentStepData?.data;
    if (!apiStep || !apiData || Object.keys(apiData).length === 0) return;

    if (apiStep === 7) {
      const raw = apiData as Record<string, unknown>;
      if (raw.is_holds_on_behalf === "yes" || raw.is_holds_on_behalf === true) {
        setHoldsOnBehalf(true);
      } else if (raw.is_holds_on_behalf === "no" || raw.is_holds_on_behalf === false) {
        setHoldsOnBehalf(false);
      }
      if (Array.isArray(raw.individuals)) {
        setIndividuals((prev) =>
          prev.length === 0
            ? (raw.individuals as Array<{ first_name: string; last_name: string; role: string }>).map((o) => ({
                first_name: o.first_name ?? "",
                last_name: o.last_name ?? "",
                role: (o.role ?? "1") as "1" | "2" | "3",
              }))
            : prev,
        );
      }
    } else if (apiStep === 9) {
      const raw = apiData as Record<string, unknown>;
      if (raw.owner_id != null) {
        setOwner9((prev) => prev.owner_id !== null ? prev : {
          owner_id: Number(raw.owner_id) || null,
          first_name: String(raw.first_name ?? ""),
          last_name: String(raw.last_name ?? ""),
          has_residental_id: raw.has_residental_id === "yes" ? "yes" : "no",
          dob: String(raw.dob ?? ""),
          nationality: raw.nationality != null ? Number(raw.nationality) : null,
          id_issuance_country: raw.id_issuance_country != null ? Number(raw.id_issuance_country) : null,
          id_type: String(raw.id_type ?? "passport"),
          residental_country_id: raw.residental_country_id != null ? Number(raw.residental_country_id) : null,
          residental_address1: String(raw.residental_address1 ?? ""),
          residental_city: String(raw.residental_city ?? ""),
          residental_state: String(raw.residental_state ?? ""),
          residental_postal_code: String(raw.residental_postal_code ?? ""),
        });
      }
    } else {
      setStepData((prev) => ({
        ...prev,
        [apiStep]: { ...(apiData as Record<string, unknown>), ...(prev[apiStep] ?? {}) },
      }));
    }
  }, [currentStepData]);

  const saveMutation = useMutation({
    mutationFn: (body: FormData | Record<string, unknown>) =>
      saveBusinessStep(api, step, body),
    onSuccess: (data) => {
      // API nests last_completed_step inside data.data
      const serverStep = data?.data?.last_completed_step ?? 0;
      if (serverStep > 0) {
        setSavedSteps(new Set(Array.from({ length: serverStep }, (_, i) => i + 1)));
      } else {
        setSavedSteps((prev) => new Set([...prev, step]));
      }
      setIncompleteSteps([]);
      if (step === 7) void qc.invalidateQueries({ queryKey: ["kyb-step", 7] });
      if (step < totalSteps) setStep((s) => s + 1);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Save failed";
      toast.error(msg);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => submitBusinessKyb(api),
    onSuccess: () => {
      toast.success("Business verification submitted");
      void qc.invalidateQueries({ queryKey: ["kyc-status"] });
      onDone();
    },
    onError: (err: unknown) => {
      const missing = Array.from({ length: totalSteps }, (_, i) => i + 1)
        .filter((s) => !savedSteps.has(s));
      setIncompleteSteps(missing);
      toast.error(err instanceof Error ? err.message : "Submission failed");
    },
  });

  const handleStepSave = () => {
    // Merge API-persisted data with any local edits so re-saves after a
    // refresh don't send an empty payload (inputs are uncontrolled).
    const data = { ...existingData, ...(stepData[step] ?? {}) };

    if (step === 1) {
      const fd = new FormData();
      fd.append("current_step", String(step));
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") fd.append(k, String(v));
      });
      const step1Files = [
        "br_certificate", "articles_memo_assoc", "certificate_incorporation",
        "partnership_agreement", "annual_return", "incumbency_good_standing",
      ];
      step1Files.forEach((key) => { if (files[key]) fd.append(key, files[key]); });
      saveMutation.mutate(fd);
    } else if (step === 7) {
      const fd = new FormData();
      fd.append("current_step", String(step));
      fd.append("is_holds_on_behalf", holdsOnBehalf ? "yes" : "no");
      individuals.forEach((o, i) => {
        fd.append(`individuals[${i}][first_name]`, o.first_name);
        fd.append(`individuals[${i}][last_name]`, o.last_name);
        fd.append(`individuals[${i}][role]`, o.role);
        if (o.middle_name) fd.append(`individuals[${i}][middle_name]`, o.middle_name);
        if (o.document) fd.append(`individuals[${i}][document]`, o.document);
      });
      if (files["shareholding_document"]) {
        fd.append("shareholding_document[]", files["shareholding_document"]);
      }
      saveMutation.mutate(fd);
    } else if (step === 6) {
      // business_location must be an array (server requirement)
      const raw = (data.business_location as string) ?? "";
      const locationArr = raw.split(",").map((s) => s.trim()).filter(Boolean);
      saveMutation.mutate({ current_step: step, business_location: locationArr });
    } else if (step === 9) {
      saveMutation.mutate({
        current_step: step,
        owner_id: owner9.owner_id,
        first_name: owner9.first_name,
        last_name: owner9.last_name,
        has_residental_id: owner9.has_residental_id,
        dob: owner9.dob,
        nationality: owner9.nationality,
        id_issuance_country: owner9.id_issuance_country,
        id_type: owner9.id_type,
        residental_country_id: owner9.residental_country_id,
        residental_address1: owner9.residental_address1,
        residental_city: owner9.residental_city,
        residental_state: owner9.residental_state,
        residental_postal_code: owner9.residental_postal_code,
      });
    } else {
      saveMutation.mutate({ current_step: step, ...data });
    }
  };

  const updateField = (key: string, value: unknown) => {
    setStepData((prev) => ({
      ...prev,
      [step]: { ...(prev[step] ?? {}), [key]: value },
    }));
  };

  const existingData = (currentStepData?.data ?? {}) as Record<string, unknown>;
  const industries = industriesData?.data ?? [];

  const stepTitles = [
    "Entity details",
    "Industry",
    "Products & services",
    "Website",
    "Annual turnover",
    "Operating locations",
    "Beneficial ownership",
    "Authorized signatory",
    "Business owners",
  ];

  const currentData = { ...existingData, ...(stepData[step] ?? {}) };

  return (
    <div className="space-y-6 max-w-lg">
      {/* Step dots — clickable, green when saved */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
          <span className="font-medium text-foreground">
            Step {step} of {totalSteps}: {stepTitles[step - 1]}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map((s) => {
            const isSaved = savedSteps.has(s);
            const isCurrent = s === step;
            const isIncomplete = incompleteSteps.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                title={stepTitles[s - 1]}
                className={cn(
                  "w-7 h-7 rounded-full text-[10px] font-semibold flex items-center justify-center flex-shrink-0 transition-colors border",
                  isIncomplete
                    ? "bg-destructive border-destructive text-white"
                    : isCurrent
                      ? "bg-black border-black text-white"
                      : isSaved
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-muted border-border text-muted-foreground hover:border-black",
                )}
              >
                {isSaved && !isCurrent ? <Check className="w-3 h-3" /> : s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Incomplete steps warning */}
      {incompleteSteps.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 space-y-2">
          <p className="text-xs font-medium text-destructive">These steps are incomplete — click to go back:</p>
          <div className="flex flex-wrap gap-2">
            {incompleteSteps.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                className="text-xs underline text-destructive hover:text-destructive/80"
              >
                Step {s}: {stepTitles[s - 1]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step content */}
      <div className="space-y-4">
        {step === 1 && (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Entity type <span className="text-destructive">*</span></label>
              <select
                className={cn(inputClass(), "appearance-none")}
                defaultValue={String(currentData.entity_type ?? "")}
                onChange={(e) => updateField("entity_type", e.target.value)}
              >
                <option value="">Select type</option>
                <option value="company_limited">Company Limited</option>
                <option value="partnership">Partnership</option>
                <option value="solotrader">Sole Trader</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Entity name <span className="text-destructive">*</span></label>
              <input
                className={inputClass()}
                defaultValue={String(currentData.entity_name ?? "")}
                onChange={(e) => updateField("entity_name", e.target.value)}
                placeholder="Acme Holdings Ltd"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Business registration number <span className="text-destructive">*</span></label>
              <input
                className={inputClass()}
                defaultValue={String(currentData.br_number ?? "")}
                onChange={(e) => updateField("br_number", e.target.value)}
                placeholder="REG-12345"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Country of registration <span className="text-destructive">*</span></label>
              <input
                className={inputClass()}
                defaultValue={String(currentData.country ?? "")}
                onChange={(e) => updateField("country", e.target.value)}
                placeholder="HK"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Registered office address <span className="text-destructive">*</span></label>
              <input
                className={inputClass()}
                defaultValue={String(currentData.registered_office_address ?? "")}
                onChange={(e) => updateField("registered_office_address", e.target.value)}
                placeholder="123 Business Ave, City"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Formation date <span className="text-destructive">*</span></label>
              <input
                type="date"
                className={inputClass()}
                defaultValue={String(currentData.formation_date ?? "")}
                onChange={(e) => updateField("formation_date", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Is registered address same as principal address? <span className="text-destructive">*</span></label>
              <div className="flex gap-2">
                {(["Yes", "No"] as const).map((opt) => {
                  const val = currentData.is_principal_address;
                  const sel = opt === "Yes" ? val === "yes" : val === "no";
                  return (
                    <button key={opt} type="button"
                      onClick={() => updateField("is_principal_address", opt === "Yes" ? "yes" : "no")}
                      className={cn(
                        "flex-1 h-9 rounded-md border text-xs font-medium transition-colors",
                        sel ? "bg-black border-black text-white" : "border-border text-muted-foreground hover:border-black hover:text-black",
                      )}
                    >{opt}</button>
                  );
                })}
              </div>
            </div>
            {currentData.is_principal_address === "no" && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Principal country <span className="text-destructive">*</span></label>
                  <input
                    className={inputClass()}
                    defaultValue={String(currentData.principal_country ?? "")}
                    onChange={(e) => updateField("principal_country", e.target.value)}
                    placeholder="US"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Principal address <span className="text-destructive">*</span></label>
                  <input
                    className={inputClass()}
                    defaultValue={String(currentData.principal_address ?? "")}
                    onChange={(e) => updateField("principal_address", e.target.value)}
                    placeholder="456 Main St, New York"
                  />
                </div>
              </>
            )}
            <FileUpload
              label="Business registration certificate"
              required
              fileName={files["br_certificate"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, br_certificate: f })); }}
            />
            <FileUpload
              label="Articles / Memorandum of Association"
              required
              fileName={files["articles_memo_assoc"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, articles_memo_assoc: f })); }}
            />
            <FileUpload
              label="Certificate of Incorporation"
              required
              fileName={files["certificate_incorporation"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, certificate_incorporation: f })); }}
            />
            <FileUpload
              label="Partnership Agreement (if applicable)"
              fileName={files["partnership_agreement"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, partnership_agreement: f })); }}
            />
            <FileUpload
              label="Latest Annual Return"
              required
              fileName={files["annual_return"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, annual_return: f })); }}
            />
            <FileUpload
              label="Certificate of Incumbency / Good Standing"
              required
              fileName={files["incumbency_good_standing"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, incumbency_good_standing: f })); }}
            />
          </>
        )}

        {step === 2 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Main industry</label>
            <select
              className={cn(inputClass(), "appearance-none")}
              defaultValue={String(currentData.main_industry_id ?? "")}
              onChange={(e) => updateField("main_industry_id", e.target.value)}
            >
              <option value="">Select industry</option>
              {industries.map((cat) => (
                <optgroup key={cat.main_category} label={cat.main_category}>
                  {cat.industries.map((ind) => (
                    <option key={ind.id} value={ind.id}>{ind.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Products & services description</label>
            <textarea
              rows={4}
              className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none placeholder:text-muted-foreground"
              defaultValue={String(currentData.product_description ?? "")}
              onChange={(e) => updateField("product_description", e.target.value)}
              placeholder="Describe what your business sells or offers..."
            />
          </div>
        )}

        {step === 4 && (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Website status</label>
              <select
                className={cn(inputClass(), "appearance-none")}
                defaultValue={String(currentData.website_status ?? "")}
                onChange={(e) => updateField("website_status", e.target.value)}
              >
                <option value="">Select...</option>
                <option value="has_website">Has a website</option>
                <option value="no_website">No website</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Website URL</label>
              <input
                type="url"
                className={inputClass()}
                defaultValue={String(currentData.urls ?? "")}
                onChange={(e) => updateField("urls", e.target.value)}
                placeholder="https://yourcompany.com"
              />
            </div>
          </>
        )}

        {step === 5 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Annual turnover range</label>
            <select
              className={cn(inputClass(), "appearance-none")}
              defaultValue={String(currentData.turnover_id ?? "")}
              onChange={(e) => updateField("turnover_id", Number(e.target.value))}
            >
              <option value="">Select range</option>
              {[
                [1, "< $10,000"],
                [2, "$10,000 – $50,000"],
                [3, "$50,000 – $250,000"],
                [4, "$250,000 – $1M"],
                [5, "$1M – $5M"],
                [6, "> $5M"],
              ].map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Business location</label>
            <input
              className={inputClass()}
              defaultValue={String(currentData.business_location ?? "")}
              onChange={(e) => updateField("business_location", e.target.value)}
              placeholder="US, GB, AE"
            />
            <p className="text-[10px] text-muted-foreground">
              Primary country or countries where the business operates
            </p>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Does the entity hold assets on behalf of others?</label>
              <div className="flex gap-2">
                {(["Yes", "No"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setHoldsOnBehalf(opt === "Yes")}
                    className={cn(
                      "flex-1 h-9 rounded-md border text-xs font-medium transition-colors",
                      holdsOnBehalf === (opt === "Yes")
                        ? "bg-black border-black text-white"
                        : "border-border text-muted-foreground hover:border-black hover:text-black",
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium">Directors / Beneficial owners</p>
              {individuals.map((o, i) => (
                <div key={i} className="p-3 border border-border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium">Individual {i + 1}</p>
                    <button
                      type="button"
                      onClick={() => setIndividuals((p) => p.filter((_, j) => j !== i))}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                  <select
                    value={o.role}
                    onChange={(e) =>
                      setIndividuals((p) => p.map((x, j) => j === i ? { ...x, role: e.target.value as "1"|"2"|"3" } : x))
                    }
                    className={cn(inputClass(), "appearance-none")}
                  >
                    <option value="1">Director</option>
                    <option value="2">Beneficial Owner</option>
                    <option value="3">Director &amp; Beneficial Owner</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="First name"
                      value={o.first_name}
                      onChange={(e) =>
                        setIndividuals((p) => p.map((x, j) => j === i ? { ...x, first_name: e.target.value } : x))
                      }
                      className={inputClass()}
                    />
                    <input
                      placeholder="Last name"
                      value={o.last_name}
                      onChange={(e) =>
                        setIndividuals((p) => p.map((x, j) => j === i ? { ...x, last_name: e.target.value } : x))
                      }
                      className={inputClass()}
                    />
                  </div>
                  <FileUpload
                    label="Identity document"
                    fileName={o.document?.name}
                    onChange={(f) =>
                      setIndividuals((p) =>
                        p.map((x, j): typeof x =>
                          j === i ? { ...x, ...(f ? { document: f } : {}) } : x,
                        )
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setIndividuals((p) => [...p, { first_name: "", last_name: "", role: "1" }])}
                className="text-xs text-muted-foreground underline hover:text-foreground"
              >
                + Add individual
              </button>
            </div>

            <FileUpload
              label="Shareholding document"
              fileName={files["shareholding_document"]?.name}
              onChange={(f) => { if (f) setFiles((p) => ({ ...p, shareholding_document: f })); }}
            />
          </div>
        )}

        {step === 8 && (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Authorized signatory (select individual from Step 7)</label>
              <select
                className={inputClass()}
                value={String(currentData.app_identify ?? "")}
                onChange={(e) => updateField("app_identify", e.target.value)}
              >
                <option value="">— select individual —</option>
                {savedIndividuals.map((ind) => (
                  <option key={ind.id} value={String(ind.id)}>
                    {ind.first_name} {ind.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Is this person authorized to act on behalf of the entity?</label>
              <div className="flex gap-2">
                {(["Yes", "No"] as const).map((opt) => {
                  const isAuthorized = currentData.is_authorized;
                  const isSelected =
                    opt === "Yes" ? isAuthorized === true || isAuthorized === "1" || isAuthorized === 1
                    : isAuthorized === false || isAuthorized === "0" || isAuthorized === 0;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField("is_authorized", opt === "Yes" ? 1 : 0)}
                      className={cn(
                        "flex-1 h-9 rounded-md border text-xs font-medium transition-colors",
                        isSelected
                          ? "bg-black border-black text-white"
                          : "border-border text-muted-foreground hover:border-black hover:text-black",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {step === 9 && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Provide details for the primary business owner.
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Owner (individual from Step 7)</label>
              <select
                className={inputClass()}
                value={owner9.owner_id ? String(owner9.owner_id) : ""}
                onChange={(e) => {
                  const id = Number(e.target.value) || null;
                  const ind = savedIndividuals.find((i) => i.id === id);
                  setOwner9((p) => ({
                    ...p, owner_id: id,
                    first_name: ind?.first_name ?? p.first_name,
                    last_name: ind?.last_name ?? p.last_name,
                  }));
                }}
              >
                <option value="">— select individual —</option>
                {savedIndividuals.map((ind) => (
                  <option key={ind.id} value={String(ind.id)}>
                    {ind.first_name} {ind.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">First name</label>
                <input className={inputClass()} value={owner9.first_name}
                  onChange={(e) => setOwner9((p) => ({ ...p, first_name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Last name</label>
                <input className={inputClass()} value={owner9.last_name}
                  onChange={(e) => setOwner9((p) => ({ ...p, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Date of birth</label>
              <input type="date" className={inputClass()} value={owner9.dob}
                onChange={(e) => setOwner9((p) => ({ ...p, dob: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Has residential ID?</label>
              <div className="flex gap-2">
                {(["Yes", "No"] as const).map((opt) => (
                  <button key={opt} type="button"
                    onClick={() => setOwner9((p) => ({ ...p, has_residental_id: opt === "Yes" ? "yes" : "no" }))}
                    className={cn(
                      "flex-1 h-9 rounded-md border text-xs font-medium transition-colors",
                      (opt === "Yes" ? owner9.has_residental_id === "yes" : owner9.has_residental_id === "no")
                        ? "bg-black border-black text-white"
                        : "border-border text-muted-foreground hover:border-black hover:text-black",
                    )}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">ID type</label>
              <select className={inputClass()} value={owner9.id_type}
                onChange={(e) => setOwner9((p) => ({ ...p, id_type: e.target.value }))}>
                <option value="passport">Passport</option>
                <option value="national_id">National ID</option>
                <option value="driving_license">Driving License</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Nationality</label>
              <select className={inputClass()}
                value={owner9.nationality ? String(owner9.nationality) : ""}
                onChange={(e) => setOwner9((p) => ({ ...p, nationality: Number(e.target.value) || null }))}>
                <option value="">— select country —</option>
                {countries.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Country of ID issuance</label>
              <select className={inputClass()}
                value={owner9.id_issuance_country ? String(owner9.id_issuance_country) : ""}
                onChange={(e) => setOwner9((p) => ({ ...p, id_issuance_country: Number(e.target.value) || null }))}>
                <option value="">— select country —</option>
                {countries.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <p className="text-xs font-medium pt-2 border-t border-border">Residential address</p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Country</label>
              <select className={inputClass()}
                value={owner9.residental_country_id ? String(owner9.residental_country_id) : ""}
                onChange={(e) => setOwner9((p) => ({ ...p, residental_country_id: Number(e.target.value) || null }))}>
                <option value="">— select country —</option>
                {countries.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Address line 1</label>
              <input className={inputClass()} placeholder="Street address"
                value={owner9.residental_address1}
                onChange={(e) => setOwner9((p) => ({ ...p, residental_address1: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">City</label>
                <input className={inputClass()} value={owner9.residental_city}
                  onChange={(e) => setOwner9((p) => ({ ...p, residental_city: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">State / Region</label>
                <input className={inputClass()} value={owner9.residental_state}
                  onChange={(e) => setOwner9((p) => ({ ...p, residental_state: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Postal code</label>
              <input className={inputClass()} value={owner9.residental_postal_code}
                onChange={(e) => setOwner9((p) => ({ ...p, residental_postal_code: e.target.value }))} />
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="flex items-center gap-1 h-10 px-4 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
        )}
        {step < totalSteps ? (
          <button
            type="button"
            onClick={handleStepSave}
            disabled={saveMutation.isPending}
            className={cn(
              "flex items-center gap-1 h-10 px-4 bg-black text-white rounded-md text-sm font-medium ml-auto",
              "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
            )}
          >
            {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Save & Continue
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex gap-2 ml-auto">
            <button
              type="button"
              onClick={handleStepSave}
              disabled={saveMutation.isPending || submitMutation.isPending}
              className={cn(
                "flex items-center gap-1 h-10 px-4 border border-border rounded-md text-sm font-medium",
                "transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed",
              )}
            >
              {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Save step
            </button>
            <button
              type="button"
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending || saveMutation.isPending}
              className={cn(
                "flex items-center gap-1 h-10 px-6 bg-black text-white rounded-md text-sm font-medium",
                "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
              )}
            >
              {submitMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit application
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main KYC View ────────────────────────────────────────────────────────────

export function KycView() {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [showAppeal, setShowAppeal] = useState(false);

  const {
    data: statusData,
    isLoading: statusLoading,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ["kyc-status"],
    queryFn: () => getKycStatus(api),
    enabled: !!token,
  });

  const startMutation = useMutation({
    mutationFn: () => startKyc(api),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["kyc-status"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to start KYC");
    },
  });

  if (statusLoading) return <KycSkeleton />;

  const status = statusData?.data as KycStatus | undefined;

  if (!status) {
    return (
      <div className="text-center py-8">
        <p className="text-sm text-muted-foreground">Unable to load KYC status.</p>
        <button
          onClick={() => void refetchStatus()}
          className="mt-2 text-xs underline text-muted-foreground hover:text-foreground"
        >
          Retry
        </button>
      </div>
    );
  }

  // kyc_status comes as string from API — normalise for comparisons
  const code = status.kyc_status;

  // ─── Not Started ──────────────────────────────────────────────────────────

  if (code === "0") {
    return (
      <div className="max-w-lg space-y-6">
        <div className="rounded-lg border border-border p-6 space-y-4 text-center">
          <div className="mx-auto w-14 h-14 rounded-full border border-border flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Verify your identity</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Complete identity verification to unlock all account features.
            </p>
          </div>
          <button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className={cn(
              "h-11 px-8 bg-black text-white rounded-md text-sm font-medium mx-auto",
              "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
              "flex items-center gap-2 mx-auto",
            )}
          >
            {startMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Start Verification
          </button>
        </div>
      </div>
    );
  }

  // ─── In Progress ─────────────────────────────────────────────────────────

  if (code === "1") {
    const isBusinessUser = status.account_type === "business";

    if (isBusinessUser) {
      return (
        <BusinessKybWizard
          onDone={() => void qc.invalidateQueries({ queryKey: ["kyc-status"] })}
          lastCompletedStep={status.last_completed_step ?? 0}
        />
      );
    }

    return (
      <PersonalKycForm
        onDone={() => void qc.invalidateQueries({ queryKey: ["kyc-status"] })}
      />
    );
  }

  // ─── Additional Info Required ─────────────────────────────────────────────

  if (code === "1.1") {
    return (
      <AdditionalInfoForm
        onDone={() => void qc.invalidateQueries({ queryKey: ["kyc-status"] })}
      />
    );
  }

  // ─── Pending Approval ────────────────────────────────────────────────────

  if (code === "2") {
    return (
      <div className="max-w-lg">
        <div className="rounded-lg border border-border p-6 space-y-4 text-center">
          <Clock className="w-8 h-8 mx-auto text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold">Under review</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Your verification is being reviewed. This typically takes 1–3 business days.
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full border border-border text-xs text-muted-foreground">
            Pending approval
          </span>
        </div>
      </div>
    );
  }

  // ─── Approved / Activated ────────────────────────────────────────────────

  if (code === "4.1" || code === "6") {
    return (
      <div className="max-w-lg">
        <div className="rounded-lg border border-border p-6 space-y-4 text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto" />
          <div>
            <h2 className="text-base font-semibold">Verified</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Your identity has been successfully verified.
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-black text-white text-xs font-medium">
            {code === "6" ? "Activated" : "Approved"}
          </span>
        </div>
      </div>
    );
  }

  // ─── Rejected / Denied ───────────────────────────────────────────────────

  if (code === "4.2" || code === "4.4" || code === "4.5") {
    const canAppeal = !status.is_final_rejected && code !== "4.5";
    return (
      <div className="max-w-lg space-y-6">
        <div className="rounded-lg border border-border p-6 space-y-3">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-destructive">
                {code === "4.4"
                  ? "Appeal denied"
                  : code === "4.5"
                    ? "Final rejection"
                    : "Verification rejected"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {code === "4.5"
                  ? "Your account verification has been permanently rejected."
                  : code === "4.4"
                    ? "Your appeal has been denied."
                    : "Your verification documents were not accepted. Please review and resubmit if possible."}
              </p>
            </div>
          </div>
        </div>

        {canAppeal && !showAppeal && (
          <button
            onClick={() => setShowAppeal(true)}
            className="h-10 px-4 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
          >
            Submit appeal
          </button>
        )}

        {canAppeal && showAppeal && (
          <AppealForm
            onDone={() => {
              setShowAppeal(false);
              void qc.invalidateQueries({ queryKey: ["kyc-status"] });
            }}
          />
        )}
      </div>
    );
  }

  // ─── Appeal Submitted ────────────────────────────────────────────────────

  if (code === "4.3") {
    return (
      <div className="max-w-lg">
        <div className="rounded-lg border border-border p-6 space-y-4 text-center">
          <Clock className="w-8 h-8 mx-auto text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold">Appeal under review</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Your appeal has been submitted and is being reviewed by our team.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Pending Activation ──────────────────────────────────────────────────

  if (code === "5") {
    return (
      <div className="max-w-lg">
        <div className="rounded-lg border border-border p-6 space-y-4 text-center">
          <Clock className="w-8 h-8 mx-auto text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold">Pending activation</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Your account has been approved and is pending final activation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="text-sm text-muted-foreground">
      Status: {status.kyc_status_label}
    </div>
  );
}

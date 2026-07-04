import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeftRight, CheckCircle } from "lucide-react-native";
import {
  createApiClient,
  getBeneficiaries,
  getTransferMethods,
  calculateTransferFee,
  createTransfer,
  getTransfers,
  getBeneficiaryName,
  getDefaultAccount,
} from "@finsaint/core";
import type {
  Beneficiary,
  TransferMethod,
  TransferDetails,
  CreateTransferRequest,
} from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";

const inputStyle = "h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white";
const btnStyle = "h-11 rounded-md bg-black items-center justify-center";

type TransferType = "internal" | "domestic" | "international";
type Step = 1 | 2 | 3 | 4 | 5 | 6;

function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const isCompleted = key === "completed";
  const isFailed = key === "failed" || key === "rejected";
  return (
    <View
      className={`px-2 py-0.5 rounded ${
        isCompleted ? "bg-black" : isFailed ? "border border-red-500" : "border border-gray-200"
      }`}
    >
      <Text
        className={`text-[10px] font-medium uppercase ${
          isCompleted ? "text-white" : isFailed ? "text-red-600" : "text-gray-500"
        }`}
      >
        {status}
      </Text>
    </View>
  );
}

function TransferHistory() {
  const token = useToken();
  const api = createApiClient(token);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["transfers-mobile", page],
    queryFn: () => getTransfers(api, { page, per_page: 20 }),
    enabled: !!token,
  });

  const transfers = data?.data?.my_transactions?.data ?? [];
  const meta = data?.data?.my_transactions;

  if (isLoading) {
    return <ActivityIndicator color="#000000" className="mt-8" />;
  }

  if (isError) {
    return (
      <View className="items-center justify-center py-16 space-y-3">
        <Text className="text-sm text-red-500">Failed to load transfers.</Text>
        <TouchableOpacity onPress={() => void refetch()}>
          <Text className="text-xs text-gray-500 underline">Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (transfers.length === 0) {
    return (
      <View className="items-center justify-center py-16">
        <ArrowLeftRight size={32} color="#d4d4d4" />
        <Text className="text-sm font-medium text-black mt-3">No transfers yet</Text>
        <Text className="text-xs text-gray-500 mt-1">Your history will appear here</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={transfers}
      keyExtractor={(t) => String((t as TransferDetails).id)}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          tintColor="#000000"
        />
      }
      renderItem={({ item }: { item: TransferDetails }) => (
        <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
          <View className="flex-1">
            <Text className="text-sm font-medium text-black">{item.recipient_name ?? "—"}</Text>
            <Text className="text-xs text-gray-400 mt-0.5 font-mono">{item.reference}</Text>
          </View>
          <View className="items-end gap-1">
            <Text className="text-sm font-medium text-black">
              {item.send_amount} {item.from_currency}
            </Text>
            <StatusBadge status={item.status_label} />
          </View>
        </View>
      )}
      ListFooterComponent={
        meta && meta.last_page > 1 ? (
          <View className="flex-row justify-between py-4">
            <TouchableOpacity
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              disabled={meta.current_page === 1}
              className="px-3 py-2 border border-gray-200 rounded disabled:opacity-40"
            >
              <Text className="text-xs text-black">Previous</Text>
            </TouchableOpacity>
            <Text className="text-xs text-gray-500 self-center">
              {meta.current_page} / {meta.last_page}
            </Text>
            <TouchableOpacity
              onPress={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              disabled={meta.current_page === meta.last_page}
              className="px-3 py-2 border border-gray-200 rounded"
            >
              <Text className="text-xs text-black">Next</Text>
            </TouchableOpacity>
          </View>
        ) : null
      }
    />
  );
}

function NewTransferFlow({ onDone }: { onDone: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const [step, setStep] = useState<Step>(1);
  const [transferType, setTransferType] = useState<TransferType>("domestic");
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<TransferMethod | null>(null);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [sourceCurrency, setSourceCurrency] = useState("USD");
  const [reason, setReason] = useState("");
  const [successRef, setSuccessRef] = useState("");

  const { data: benData, isLoading: benLoading, isError: benError, refetch: refetchBen } = useQuery({
    queryKey: ["beneficiaries-mobile"],
    queryFn: () => getBeneficiaries(api, { per_page: 50 }),
    enabled: !!token,
  });

  const { data: methodsData, isLoading: methodsLoading, isError: methodsError, refetch: refetchMethods } = useQuery({
    queryKey: ["methods-mobile", transferType],
    queryFn: () => getTransferMethods(api, transferType),
    enabled: !!token && step >= 3,
  });

  const { data: feeData, isLoading: feeLoading, isError: feeError, refetch: refetchFee } = useQuery({
    queryKey: ["fee-mobile", amount, currency, sourceCurrency, selectedMethod?.id],
    queryFn: () =>
      calculateTransferFee(api, {
        amount,
        from_currency: sourceCurrency,
        to_currency: currency,
        method_id: String(selectedMethod!.id),
        type: transferType,
      }),
    enabled: !!token && step === 4 && !!amount && !!selectedMethod,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createTransfer(api, {
        beneficiary_id: selectedBeneficiary!.id,
        transfer_amount: amount,
        transfer_currency: currency,
        // Backend expects the method slug (e.g. "swift"), not the numeric portal_transfer_methods id.
        transfer_method: selectedMethod!.name.toLowerCase() as CreateTransferRequest["transfer_method"],
        reason,
        source_currency: sourceCurrency,
        request_id: crypto.randomUUID(),
      }),
    onSuccess: (res) => {
      setSuccessRef(res.data.transaction_key);
      setStep(6);
      void qc.invalidateQueries({ queryKey: ["transfers-mobile"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Transfer failed");
    },
  });

  const beneficiaries = (benData?.data?.data ?? []).filter(
    (b: Beneficiary) => b.type === transferType,
  );
  const methods = methodsData?.data ?? [];
  const fee = feeData?.data;

  if (step === 6) {
    return (
      <View className="items-center py-12 space-y-4">
        <View className="w-12 h-12 rounded-full bg-black items-center justify-center">
          <CheckCircle size={24} color="white" />
        </View>
        <Text className="text-base font-semibold text-black">Transfer submitted</Text>
        <Text className="text-xs text-gray-500 font-mono">{successRef}</Text>
        <TouchableOpacity
          onPress={onDone}
          className="h-11 px-8 rounded-md bg-black items-center justify-center mt-4"
        >
          <Text className="text-white text-sm font-medium">Done</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-5 space-y-4"
      keyboardShouldPersistTaps="handled"
    >
      {/* Step 1: Type */}
      {step === 1 && (
        <View className="space-y-3">
          <Text className="text-sm font-medium text-black">Select transfer type</Text>
          {(["internal", "domestic", "international"] as TransferType[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => { setTransferType(t); setStep(2); }}
              className="flex-row items-center justify-between p-4 border border-gray-200 rounded-lg"
            >
              <View>
                <Text className="text-sm font-medium text-black capitalize">{t}</Text>
                <Text className="text-xs text-gray-500 mt-0.5">
                  {t === "internal" ? "Between your own accounts" : t === "domestic" ? "Within your country" : "Cross-border transfer"}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Step 2: Beneficiary */}
      {step === 2 && (
        <View className="space-y-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-black">Select beneficiary</Text>
            <TouchableOpacity onPress={() => setStep(1)}>
              <Text className="text-xs text-gray-500">Back</Text>
            </TouchableOpacity>
          </View>
          {benLoading ? (
            <ActivityIndicator color="#000" />
          ) : benError ? (
            <View className="py-8 items-center space-y-2">
              <Text className="text-sm text-red-500">Failed to load beneficiaries.</Text>
              <TouchableOpacity onPress={() => void refetchBen()}>
                <Text className="text-xs text-gray-500 underline">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : beneficiaries.length === 0 ? (
            <Text className="text-sm text-gray-500 text-center py-8">
              No beneficiaries for this type. Add one first.
            </Text>
          ) : (
            beneficiaries.map((b: Beneficiary) => {
              const account = getDefaultAccount(b);
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => { setSelectedBeneficiary(b); if (account?.currency) setCurrency(account.currency); setStep(3); }}
                  className="p-4 border border-gray-200 rounded-lg"
                >
                  <Text className="text-sm font-medium text-black">{getBeneficiaryName(b)}</Text>
                  <Text className="text-xs text-gray-400 mt-0.5">
                    {account?.account_number ?? "—"}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}

      {/* Step 3: Amount & Method */}
      {step === 3 && (
        <View className="space-y-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-black">Amount & method</Text>
            <TouchableOpacity onPress={() => setStep(2)}>
              <Text className="text-xs text-gray-500">Back</Text>
            </TouchableOpacity>
          </View>

          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Amount</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0.00"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1 space-y-1.5">
              <Text className="text-xs font-medium text-black">Source currency</Text>
              <TextInput
                value={sourceCurrency}
                onChangeText={setSourceCurrency}
                placeholder="USD"
                autoCapitalize="characters"
                className={inputStyle}
                placeholderTextColor="#a3a3a3"
              />
            </View>
            <View className="flex-1 space-y-1.5">
              <Text className="text-xs font-medium text-black">Transfer currency</Text>
              <TextInput
                value={currency}
                onChangeText={setCurrency}
                placeholder="USD"
                autoCapitalize="characters"
                className={inputStyle}
                placeholderTextColor="#a3a3a3"
              />
            </View>
          </View>

          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Reason</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Invoice payment"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          {methodsLoading ? (
            <ActivityIndicator color="#000" />
          ) : methodsError ? (
            <View className="py-4 items-center space-y-2">
              <Text className="text-sm text-red-500">Failed to load methods.</Text>
              <TouchableOpacity onPress={() => void refetchMethods()}>
                <Text className="text-xs text-gray-500 underline">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="space-y-1.5">
              <Text className="text-xs font-medium text-black">Method</Text>
              {methods.map((m: TransferMethod) => (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setSelectedMethod(m)}
                  className={`p-3 border rounded-lg ${selectedMethod?.id === m.id ? "border-black bg-gray-50" : "border-gray-200"}`}
                >
                  <Text className="text-sm font-medium text-black">{m.name}</Text>
                  {m.description && (
                    <Text className="text-xs text-gray-500">{m.description}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            onPress={() => setStep(4)}
            disabled={!amount || !selectedMethod}
            className={`${btnStyle} ${!amount || !selectedMethod ? "opacity-40" : ""}`}
          >
            <Text className="text-white text-sm font-medium">Preview fees</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step 4: Fee preview */}
      {step === 4 && (
        <View className="space-y-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-black">Summary</Text>
            <TouchableOpacity onPress={() => setStep(3)}>
              <Text className="text-xs text-gray-500">Back</Text>
            </TouchableOpacity>
          </View>

          {feeLoading ? (
            <ActivityIndicator color="#000" />
          ) : feeError ? (
            <View className="py-4 items-center space-y-2">
              <Text className="text-sm text-red-500">Failed to calculate fees.</Text>
              <TouchableOpacity onPress={() => void refetchFee()}>
                <Text className="text-xs text-gray-500 underline">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : fee ? (
            <View className="border border-gray-200 rounded-lg divide-y divide-gray-100">
              {[
                ["Amount", `${amount} ${currency}`],
                ["Fee", `${fee.fee} ${fee.from_currency}`],
                fee.rate_label ? ["Exchange rate", fee.rate_label] : null,
                ["Recipient gets", `${fee.recipient_gets} ${fee.to_currency}`],
                ["Total debit", `${fee.send_amount + fee.fee} ${fee.from_currency}`],
              ]
                .filter(Boolean)
                .map((row) => (
                  <View key={row![0]} className="flex-row justify-between px-4 py-3">
                    <Text className="text-xs text-gray-500">{row![0]}</Text>
                    <Text className={`text-xs font-medium text-black ${row![0] === "Total debit" ? "font-semibold" : ""}`}>
                      {row![1]}
                    </Text>
                  </View>
                ))}
            </View>
          ) : (
            <Text className="text-sm text-gray-500 text-center py-4">
              Unable to calculate fees. Check your inputs.
            </Text>
          )}

          <TouchableOpacity
            onPress={() => setStep(5)}
            disabled={!fee}
            className={`${btnStyle} ${!fee ? "opacity-40" : ""}`}
          >
            <Text className="text-white text-sm font-medium">Confirm & send</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step 5: Confirm */}
      {step === 5 && (
        <View className="space-y-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-black">Confirm transfer</Text>
            <TouchableOpacity onPress={() => setStep(4)}>
              <Text className="text-xs text-gray-500">Back</Text>
            </TouchableOpacity>
          </View>

          <View className="border border-gray-200 rounded-lg p-4 space-y-2">
            <Text className="text-xs text-gray-500">
              To: <Text className="text-black font-medium">{selectedBeneficiary ? getBeneficiaryName(selectedBeneficiary) : ""}</Text>
            </Text>
            <Text className="text-xs text-gray-500">
              Amount: <Text className="text-black font-medium">{amount} {currency}</Text>
            </Text>
            {fee && (
              <Text className="text-xs text-gray-500">
                Total: <Text className="text-black font-semibold">{fee.send_amount + fee.fee} {fee.from_currency}</Text>
              </Text>
            )}
          </View>

          <TouchableOpacity
            onPress={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className={`${btnStyle} flex-row justify-center gap-2 ${createMutation.isPending ? "opacity-60" : ""}`}
          >
            {createMutation.isPending && <ActivityIndicator color="white" size="small" />}
            <Text className="text-white text-sm font-medium">Submit transfer</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

export default function TransfersScreen() {
  const [tab, setTab] = useState<"new" | "history">("new");
  const [formKey, setFormKey] = useState(0);

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-5 pt-4 pb-2">
        <Text className="text-lg font-semibold text-black">Transfers</Text>
      </View>

      {/* Tabs */}
      <View className="flex-row px-5 border-b border-gray-200">
        {(["new", "history"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            className={`py-2.5 mr-4 border-b-2 ${tab === t ? "border-black" : "border-transparent"}`}
          >
            <Text
              className={`text-sm font-medium ${tab === t ? "text-black" : "text-gray-500"}`}
            >
              {t === "new" ? "New Transfer" : "History"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "new" ? (
        <NewTransferFlow
          key={formKey}
          onDone={() => {
            setTab("history");
            setFormKey((k) => k + 1);
          }}
        />
      ) : (
        <View className="flex-1 px-5">
          <TransferHistory />
        </View>
      )}
    </SafeAreaView>
  );
}

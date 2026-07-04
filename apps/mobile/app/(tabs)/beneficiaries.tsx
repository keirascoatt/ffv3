import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Trash2, BookUser, X } from "lucide-react-native";
import {
  createApiClient,
  getBeneficiaries,
  createBeneficiary,
  deleteBeneficiary,
  getBeneficiaryName,
  getDefaultAccount,
} from "@finsaint/core";
import type { Beneficiary } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";

const inputStyle = "h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white";

type BeneficiaryType = "internal" | "domestic" | "international";
type EntityType = "individual" | "corporate";

function TypeBadge({ type }: { type: string }) {
  const isInternal = type === "internal";
  return (
    <View
      className={`px-2 py-0.5 rounded ${isInternal ? "bg-black" : "border border-gray-200"}`}
    >
      <Text
        className={`text-[10px] font-medium uppercase ${isInternal ? "text-white" : "text-gray-500"}`}
      >
        {type}
      </Text>
    </View>
  );
}

function AddBeneficiaryModal({ onClose }: { onClose: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const [type, setType] = useState<BeneficiaryType>("domestic");
  const [entityType, setEntityType] = useState<EntityType>("individual");
  const [name, setName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [iban, setIban] = useState("");
  const [swiftBic, setSwiftBic] = useState("");
  const [bankName, setBankName] = useState("");
  const [currency, setCurrency] = useState("");
  const [email, setEmail] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("type", type);
      fd.append("entity_type", entityType);
      fd.append("name", name);
      if (type === "international" && iban) fd.append("iban", iban);
      else if (accountNumber) fd.append("account_number", accountNumber);
      if (swiftBic) fd.append("swift_bic", swiftBic);
      if (bankName) fd.append("bank_name", bankName);
      if (currency) fd.append("currency", currency);
      if (email) fd.append("email", email);
      return createBeneficiary(api, fd);
    },
    onSuccess: () => {
      toast.success("Beneficiary added");
      void qc.invalidateQueries({ queryKey: ["beneficiaries-mobile"] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to add");
    },
  });

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">
          <Text className="text-sm font-semibold text-black">Add Beneficiary</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={20} color="#737373" />
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="p-5 space-y-4"
          keyboardShouldPersistTaps="handled"
        >
          {/* Type */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Type</Text>
            <View className="flex-row gap-2">
              {(["internal", "domestic", "international"] as BeneficiaryType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setType(t)}
                  className={`flex-1 h-9 rounded-md border items-center justify-center ${
                    type === t ? "bg-black border-black" : "border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium capitalize ${type === t ? "text-white" : "text-gray-500"}`}
                  >
                    {t === "international" ? "Intl" : t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Entity type */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Entity type</Text>
            <View className="flex-row gap-2">
              {(["individual", "corporate"] as EntityType[]).map((et) => (
                <TouchableOpacity
                  key={et}
                  onPress={() => setEntityType(et)}
                  className={`flex-1 h-9 rounded-md border items-center justify-center ${
                    entityType === et ? "bg-black border-black" : "border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium capitalize ${entityType === et ? "text-white" : "text-gray-500"}`}
                  >
                    {et}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Name */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Full name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="John Doe"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          {/* Account / IBAN */}
          {type === "international" ? (
            <View className="space-y-1.5">
              <Text className="text-xs font-medium text-black">IBAN</Text>
              <TextInput
                value={iban}
                onChangeText={setIban}
                placeholder="GB29 NWBK 6016 1331..."
                autoCapitalize="characters"
                className={inputStyle}
                placeholderTextColor="#a3a3a3"
              />
            </View>
          ) : (
            <View className="space-y-1.5">
              <Text className="text-xs font-medium text-black">Account number</Text>
              <TextInput
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="000123456789"
                keyboardType="numeric"
                className={inputStyle}
                placeholderTextColor="#a3a3a3"
              />
            </View>
          )}

          {/* SWIFT */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">SWIFT / BIC (optional)</Text>
            <TextInput
              value={swiftBic}
              onChangeText={setSwiftBic}
              placeholder="AAABGB21XXX"
              autoCapitalize="characters"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          {/* Bank name */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Bank name (optional)</Text>
            <TextInput
              value={bankName}
              onChangeText={setBankName}
              placeholder="First National Bank"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          {/* Currency */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Currency (optional)</Text>
            <TextInput
              value={currency}
              onChangeText={setCurrency}
              placeholder="USD"
              autoCapitalize="characters"
              maxLength={3}
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          {/* Email */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Email (optional)</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="beneficiary@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              className={inputStyle}
              placeholderTextColor="#a3a3a3"
            />
          </View>

          <View className="flex-row gap-3 pt-2">
            <TouchableOpacity
              onPress={onClose}
              className="flex-1 h-11 border border-gray-200 rounded-md items-center justify-center"
            >
              <Text className="text-sm font-medium text-black">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => mutation.mutate()}
              disabled={mutation.isPending || !name}
              className={`flex-1 h-11 rounded-md bg-black items-center justify-center flex-row gap-2 ${
                mutation.isPending || !name ? "opacity-40" : ""
              }`}
            >
              {mutation.isPending && <ActivityIndicator color="white" size="small" />}
              <Text className="text-white text-sm font-medium">Add</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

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
      void qc.invalidateQueries({ queryKey: ["beneficiaries-mobile"] });
      onCancel();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    },
  });

  return (
    <Modal visible transparent animationType="fade">
      <View className="flex-1 bg-black/20 items-center justify-center px-8">
        <View className="bg-white rounded-xl p-6 w-full max-w-sm space-y-4">
          <Text className="text-sm font-semibold text-black">Delete beneficiary?</Text>
          <Text className="text-sm text-gray-500">
            <Text className="font-medium text-black">{getBeneficiaryName(beneficiary)}</Text> will be permanently removed.
          </Text>
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={onCancel}
              className="flex-1 h-10 border border-gray-200 rounded-md items-center justify-center"
            >
              <Text className="text-sm font-medium text-black">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={`flex-1 h-10 rounded-md bg-red-600 items-center justify-center flex-row gap-2 ${mutation.isPending ? "opacity-60" : ""}`}
            >
              {mutation.isPending && <ActivityIndicator color="white" size="small" />}
              <Text className="text-white text-sm font-medium">Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function BeneficiariesScreen() {
  const token = useToken();
  const api = createApiClient(token);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<Beneficiary | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["beneficiaries-mobile", page],
    queryFn: () => getBeneficiaries(api, { page, per_page: 20 }),
    enabled: !!token,
  });

  const beneficiaries = data?.data?.data ?? [];

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
        <Text className="text-lg font-semibold text-black">Beneficiaries</Text>
        <TouchableOpacity
          onPress={() => setShowAdd(true)}
          className="w-9 h-9 rounded-full bg-black items-center justify-center"
        >
          <Plus size={18} color="white" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator color="#000000" className="mt-8" />
      ) : isError ? (
        <View className="items-center mt-12 space-y-3">
          <Text className="text-sm text-red-500">Failed to load beneficiaries.</Text>
          <TouchableOpacity onPress={() => void refetch()}>
            <Text className="text-xs text-gray-500 underline">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={beneficiaries}
          keyExtractor={(b) => String((b as Beneficiary).id)}
          contentContainerClassName="px-5 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor="#000000"
            />
          }
          ListEmptyComponent={
            <View className="items-center py-16">
              <BookUser size={32} color="#d4d4d4" />
              <Text className="text-sm font-medium text-black mt-3">No beneficiaries yet</Text>
              <Text className="text-xs text-gray-500 mt-1">Tap + to add one</Text>
            </View>
          }
          renderItem={({ item }: { item: Beneficiary }) => {
            const account = getDefaultAccount(item);
            return (
              <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
                <View className="flex-1">
                  <Text className="text-sm font-medium text-black">{getBeneficiaryName(item)}</Text>
                  <Text className="text-xs text-gray-400 mt-0.5">
                    {account?.account_number ?? account?.bank_name ?? "—"}
                  </Text>
                </View>
                <View className="flex-row items-center gap-3">
                  <TypeBadge type={item.type} />
                  <TouchableOpacity onPress={() => setDeleting(item)}>
                    <Trash2 size={16} color="#737373" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      {showAdd && <AddBeneficiaryModal onClose={() => setShowAdd(false)} />}
      {deleting && (
        <DeleteConfirm beneficiary={deleting} onCancel={() => setDeleting(null)} />
      )}
    </SafeAreaView>
  );
}

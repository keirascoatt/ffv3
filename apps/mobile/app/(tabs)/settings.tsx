import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LogOut } from "lucide-react-native";
import {
  createApiClient,
  getProfile,
  updateProfile,
  logout,
} from "@finsaint/core";
import { useToken, useAuth } from "@finsaint/auth/context";
import { useState, useEffect } from "react";

const inputStyle = "h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white";

export default function SettingsScreen() {
  const token = useToken();
  const api = createApiClient(token);
  const { logout: authLogout } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["profile-mobile"],
    queryFn: () => getProfile(api),
    enabled: !!token,
  });

  const profile = data?.data;

  // Profile form state
  const [fName, setFName] = useState("");
  const [lName, setLName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [department, setDepartment] = useState("");

  useEffect(() => {
    if (profile) {
      setFName(profile.f_name);
      setLName(profile.l_name);
      setEmail(profile.email);
      setWhatsapp(profile.whatsapp_no ?? "");
      setDepartment(profile.department ?? "");
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof updateProfile>[1] = {
        f_name: fName,
        l_name: lName,
        email,
      };
      if (whatsapp) payload.whatsapp_no = whatsapp;
      if (department) payload.department = department;
      return updateProfile(api, payload);
    },
    onSuccess: () => {
      toast.success("Profile updated");
      void qc.invalidateQueries({ queryKey: ["profile-mobile"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Update failed");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => logout(token ?? ""),
    onSuccess: () => authLogout(),
    onError: () => authLogout(),
  });

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="pt-4 pb-6">
          <Text className="text-lg font-semibold text-black">Settings</Text>
          <Text className="text-sm text-gray-500 mt-0.5">Profile & account preferences</Text>
        </View>

        {/* Profile Section */}
        <View className="mb-8">
          <Text className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
            Profile
          </Text>

          {isLoading ? (
            <View className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <View key={i} className="h-11 rounded-md border border-gray-100 bg-gray-50" />
              ))}
            </View>
          ) : isError ? (
            <View className="py-4 items-center space-y-2">
              <Text className="text-sm text-red-500">Failed to load profile.</Text>
              <TouchableOpacity onPress={() => void refetch()}>
                <Text className="text-xs text-gray-500 underline">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="space-y-3">
              <View className="flex-row gap-2">
                <View className="flex-1 space-y-1">
                  <Text className="text-xs font-medium text-black">First name</Text>
                  <TextInput
                    value={fName}
                    onChangeText={setFName}
                    className={inputStyle}
                    placeholderTextColor="#a3a3a3"
                  />
                </View>
                <View className="flex-1 space-y-1">
                  <Text className="text-xs font-medium text-black">Last name</Text>
                  <TextInput
                    value={lName}
                    onChangeText={setLName}
                    className={inputStyle}
                    placeholderTextColor="#a3a3a3"
                  />
                </View>
              </View>

              <View className="space-y-1">
                <Text className="text-xs font-medium text-black">Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  className={inputStyle}
                  placeholderTextColor="#a3a3a3"
                />
              </View>

              <View className="space-y-1">
                <Text className="text-xs font-medium text-black">WhatsApp (optional)</Text>
                <TextInput
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  keyboardType="phone-pad"
                  placeholder="+1 555 0100"
                  className={inputStyle}
                  placeholderTextColor="#a3a3a3"
                />
              </View>

              <View className="space-y-1">
                <Text className="text-xs font-medium text-black">Department (optional)</Text>
                <TextInput
                  value={department}
                  onChangeText={setDepartment}
                  placeholder="e.g. Finance"
                  className={inputStyle}
                  placeholderTextColor="#a3a3a3"
                />
              </View>

              <TouchableOpacity
                onPress={() => updateMutation.mutate()}
                disabled={updateMutation.isPending}
                className={`h-11 rounded-md bg-black items-center justify-center flex-row gap-2 ${updateMutation.isPending ? "opacity-60" : ""}`}
              >
                {updateMutation.isPending && <ActivityIndicator color="white" size="small" />}
                <Text className="text-white text-sm font-medium">Save changes</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Account Info */}
        <View className="mb-8">
          <Text className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
            Account
          </Text>

          <View className="border border-gray-200 rounded-lg divide-y divide-gray-100">
            {[
              ["Account type", profile?.account_type ? (profile.account_type.charAt(0).toUpperCase() + profile.account_type.slice(1)) : "—"],
              ["Country", profile?.country ?? "—"],
              ["Role", profile?.role ?? "—"],
            ].map(([label, value]) => (
              <View key={label} className="flex-row justify-between items-center px-4 py-3">
                <Text className="text-xs text-gray-500">{label}</Text>
                <Text className="text-xs font-medium text-black">{value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Sign out */}
        <TouchableOpacity
          onPress={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className={`flex-row items-center gap-2 h-11 px-4 border border-red-200 rounded-md ${logoutMutation.isPending ? "opacity-60" : ""}`}
        >
          {logoutMutation.isPending ? (
            <ActivityIndicator color="#dc2626" size="small" />
          ) : (
            <LogOut size={16} color="#dc2626" />
          )}
          <Text className="text-sm font-medium text-red-600">Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

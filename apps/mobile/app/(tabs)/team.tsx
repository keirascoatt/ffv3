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
import { Plus, Trash2, Users, X } from "lucide-react-native";
import {
  createApiClient,
  getTeamMembers,
  createTeamMember,
  deleteTeamMember,
  getRoles,
} from "@finsaint/core";
import type { TeamMember, Role } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";

const inputStyle = "h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white";

function InviteModal({ onClose }: { onClose: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [roleId, setRoleId] = useState("");

  const { data: rolesData, isError: rolesError, refetch: refetchRoles } = useQuery({
    queryKey: ["roles-mobile"],
    queryFn: () => getRoles(api, { per_page: 50 }),
    enabled: !!token,
  });
  const roles = rolesData?.data?.data ?? [];

  const mutation = useMutation({
    mutationFn: () => {
      const payload: Parameters<typeof createTeamMember>[1] = {
        first_name: firstName,
        last_name: lastName,
        email,
        status,
        role: roleId,
        password,
      };
      if (phone) payload.phone_number = phone;
      return createTeamMember(api, payload);
    },
    onSuccess: () => {
      toast.success("Member invited");
      void qc.invalidateQueries({ queryKey: ["team-members-mobile"] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to invite");
    },
  });

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">
          <Text className="text-sm font-semibold text-black">Invite Member</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={20} color="#737373" />
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="p-5 space-y-4"
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row gap-2">
            <View className="flex-1 space-y-1.5">
              <Text className="text-xs font-medium text-black">First name</Text>
              <TextInput value={firstName} onChangeText={setFirstName} placeholder="John" className={inputStyle} placeholderTextColor="#a3a3a3" />
            </View>
            <View className="flex-1 space-y-1.5">
              <Text className="text-xs font-medium text-black">Last name</Text>
              <TextInput value={lastName} onChangeText={setLastName} placeholder="Doe" className={inputStyle} placeholderTextColor="#a3a3a3" />
            </View>
          </View>

          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Email</Text>
            <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="john@company.com" className={inputStyle} placeholderTextColor="#a3a3a3" />
          </View>

          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Phone (optional)</Text>
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+1 555 0100" className={inputStyle} placeholderTextColor="#a3a3a3" />
          </View>

          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Password</Text>
            <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" className={inputStyle} placeholderTextColor="#a3a3a3" />
          </View>

          {/* Role selector */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Role</Text>
            {rolesError ? (
              <View className="flex-row items-center gap-2">
                <Text className="text-xs text-red-500">Failed to load roles.</Text>
                <TouchableOpacity onPress={() => void refetchRoles()}>
                  <Text className="text-xs text-gray-500 underline">Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {roles.map((r: Role) => (
                    <TouchableOpacity
                      key={r.id}
                      onPress={() => setRoleId(String(r.id))}
                      className={`px-3 h-9 rounded-md border items-center justify-center ${
                        roleId === String(r.id) ? "bg-black border-black" : "border-gray-200"
                      }`}
                    >
                      <Text className={`text-xs font-medium ${roleId === String(r.id) ? "text-white" : "text-gray-500"}`}>
                        {r.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>

          {/* Status */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-black">Status</Text>
            <View className="flex-row gap-2">
              {(["active", "inactive"] as const).map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setStatus(s)}
                  className={`flex-1 h-9 rounded-md border items-center justify-center ${
                    status === s ? "bg-black border-black" : "border-gray-200"
                  }`}
                >
                  <Text className={`text-xs font-medium capitalize ${status === s ? "text-white" : "text-gray-500"}`}>
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="flex-row gap-3 pt-2">
            <TouchableOpacity onPress={onClose} className="flex-1 h-11 border border-gray-200 rounded-md items-center justify-center">
              <Text className="text-sm font-medium text-black">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => mutation.mutate()}
              disabled={mutation.isPending || !firstName || !email || !password}
              className={`flex-1 h-11 rounded-md bg-black items-center justify-center flex-row gap-2 ${
                mutation.isPending || !firstName || !email || !password ? "opacity-40" : ""
              }`}
            >
              {mutation.isPending && <ActivityIndicator color="white" size="small" />}
              <Text className="text-white text-sm font-medium">Invite</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function DeleteConfirm({
  member,
  onCancel,
}: {
  member: TeamMember;
  onCancel: () => void;
}) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => deleteTeamMember(api, member.id),
    onSuccess: () => {
      toast.success("Member removed");
      void qc.invalidateQueries({ queryKey: ["team-members-mobile"] });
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
          <Text className="text-sm font-semibold text-black">Remove member?</Text>
          <Text className="text-sm text-gray-500">
            <Text className="font-medium text-black">{member.first_name} {member.last_name}</Text> will be removed.
          </Text>
          <View className="flex-row gap-3">
            <TouchableOpacity onPress={onCancel} className="flex-1 h-10 border border-gray-200 rounded-md items-center justify-center">
              <Text className="text-sm text-black">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={`flex-1 h-10 rounded-md bg-red-600 items-center justify-center flex-row gap-2 ${mutation.isPending ? "opacity-60" : ""}`}
            >
              {mutation.isPending && <ActivityIndicator color="white" size="small" />}
              <Text className="text-white text-sm font-medium">Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function TeamScreen() {
  const token = useToken();
  const api = createApiClient(token);
  const [showInvite, setShowInvite] = useState(false);
  const [deleting, setDeleting] = useState<TeamMember | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["team-members-mobile", page],
    queryFn: () => getTeamMembers(api, { page, per_page: 20 }),
    enabled: !!token,
  });

  const members = data?.data?.data ?? [];

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
        <Text className="text-lg font-semibold text-black">Team</Text>
        <TouchableOpacity
          onPress={() => setShowInvite(true)}
          className="w-9 h-9 rounded-full bg-black items-center justify-center"
        >
          <Plus size={18} color="white" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator color="#000000" className="mt-8" />
      ) : isError ? (
        <View className="items-center mt-12 space-y-3">
          <Text className="text-sm text-red-500">Failed to load team members.</Text>
          <TouchableOpacity onPress={() => void refetch()}>
            <Text className="text-xs text-gray-500 underline">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={members}
          keyExtractor={(m) => String((m as TeamMember).id)}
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
              <Users size={32} color="#d4d4d4" />
              <Text className="text-sm font-medium text-black mt-3">No team members yet</Text>
              <Text className="text-xs text-gray-500 mt-1">Tap + to invite someone</Text>
            </View>
          }
          renderItem={({ item }: { item: TeamMember }) => (
            <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
              <View className="flex-1">
                <Text className="text-sm font-medium text-black">{item.first_name} {item.last_name}</Text>
                <Text className="text-xs text-gray-400 mt-0.5">
                  {item.email} · {item.role ?? "—"}
                </Text>
              </View>
              <View className="flex-row items-center gap-3">
                <View
                  className={`px-2 py-0.5 rounded ${item.status === "active" ? "bg-black" : "border border-gray-200"}`}
                >
                  <Text
                    className={`text-[10px] font-medium uppercase ${item.status === "active" ? "text-white" : "text-gray-500"}`}
                  >
                    {item.status}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDeleting(item)}>
                  <Trash2 size={16} color="#737373" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {showInvite && <InviteModal onClose={() => setShowInvite(false)} />}
      {deleting && <DeleteConfirm member={deleting} onCancel={() => setDeleting(null)} />}
    </SafeAreaView>
  );
}

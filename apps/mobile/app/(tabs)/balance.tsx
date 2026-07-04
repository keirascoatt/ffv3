import { View, Text, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { createApiClient, getBalance } from "@finsaint/core";
import { useToken, useAuth } from "@finsaint/auth/context";

function formatAmount(amount: number, currency: string): string {
  const num = amount;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export default function BalanceScreen() {
  const token = useToken();
  const { user } = useAuth();
  const api = createApiClient(token);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["balance"],
    queryFn: () => getBalance(api),
    enabled: !!token,
  });

  const balances = Object.entries(data?.data?.balances ?? {});

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-5"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor="#000000"
          />
        }
      >
        {/* Header */}
        <View className="mb-6">
          <Text className="text-lg font-semibold text-black">
            {user ? `Hi, ${user.f_name}` : "Balance"}
          </Text>
          <Text className="text-sm text-gray-500 mt-0.5">
            Your account balances
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator color="#000000" />
        ) : isError ? (
          <View className="items-center mt-10 space-y-3">
            <Text className="text-sm text-red-500 text-center">Unable to load balances.</Text>
            <TouchableOpacity onPress={() => void refetch()}>
              <Text className="text-xs text-gray-500 underline">Retry</Text>
            </TouchableOpacity>
          </View>
        ) : balances.length === 0 ? (
          <Text className="text-sm text-gray-500 text-center mt-10">
            No balances found
          </Text>
        ) : (
          <View className="space-y-3">
            {balances.map(([currencyCode, amount]) => (
              <View
                key={currencyCode}
                className="border border-gray-200 rounded-lg p-4"
              >
                <Text className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                  {currencyCode}
                </Text>
                <Text
                  className={`text-2xl font-semibold ${amount < 0 ? "text-red-600" : "text-black"}`}
                >
                  {formatAmount(amount, currencyCode)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

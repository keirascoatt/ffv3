import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner-native";
import { login, send2Fa, verify2Fa } from "@finsaint/core";
import { loginSchema, type LoginInput } from "@finsaint/core/schemas";
import { useAuth } from "@finsaint/auth/context";
import { SafeAreaView } from "react-native-safe-area-context";

type Step = "credentials" | "2fa";

export default function LoginScreen() {
  const router = useRouter();
  const { setToken, setTempToken, tempToken } = useAuth();
  const [step, setStep] = useState<Step>("credentials");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { device_name: Platform.OS },
  });

  const onSubmit = async (data: LoginInput) => {
    setIsLoading(true);
    try {
      const res = await login(data);
      if (res.data?.temp_token) {
        setTempToken(res.data.temp_token);
        await send2Fa({ method: "email" }, res.data.temp_token);
        setStep("2fa");
        toast.success("Verification code sent");
      } else if (res.data?.token) {
        await setToken(res.data.token);
        router.replace("/(tabs)/balance");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const onVerify = async () => {
    if (!tempToken || otp.length !== 4) return;
    setIsLoading(true);
    try {
      const res = await verify2Fa({ otp, method: "email" }, tempToken);
      await setToken(res.data.token);
      router.replace("/(tabs)/balance");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-center px-6"
      >
        {/* Brand */}
        <View className="mb-10">
          <Text className="text-2xl font-semibold text-black tracking-tight">
            Finsaint
          </Text>
          <Text className="mt-1 text-sm text-gray-500">
            {step === "credentials" ? "Sign in to your account" : "Enter verification code"}
          </Text>
        </View>

        {step === "credentials" ? (
          <View className="space-y-4">
            {/* Login field */}
            <Controller
              control={control}
              name="login"
              render={({ field: { onChange, value } }) => (
                <View className="space-y-1.5">
                  <Text className="text-xs font-medium text-black">Email or phone</Text>
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="username"
                    className="h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white"
                    placeholderTextColor="#a3a3a3"
                  />
                  {errors.login && (
                    <Text className="text-xs text-red-500">{errors.login.message}</Text>
                  )}
                </View>
              )}
            />

            {/* Password field */}
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <View className="space-y-1.5">
                  <Text className="text-xs font-medium text-black">Password</Text>
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="••••••••"
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    className="h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white"
                    placeholderTextColor="#a3a3a3"
                  />
                  {errors.password && (
                    <Text className="text-xs text-red-500">{errors.password.message}</Text>
                  )}
                </View>
              )}
            />

            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              className="h-11 rounded-md bg-black items-center justify-center mt-2"
            >
              {isLoading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white text-sm font-medium">Sign in</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(auth)/register")}
              className="items-center mt-3"
            >
              <Text className="text-xs text-gray-500">
                Don&apos;t have an account?{" "}
                <Text className="text-black underline">Create one</Text>
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="space-y-4">
            <TextInput
              value={otp}
              onChangeText={(v) => setOtp(v.replace(/\D/g, "").slice(0, 4))}
              placeholder="0000"
              keyboardType="number-pad"
              maxLength={4}
              className="h-14 px-4 text-center text-2xl tracking-widest border border-gray-200 rounded-md text-black bg-white"
              placeholderTextColor="#a3a3a3"
            />
            <TouchableOpacity
              onPress={onVerify}
              disabled={isLoading || otp.length !== 4}
              className="h-11 rounded-md bg-black items-center justify-center"
            >
              {isLoading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white text-sm font-medium">Verify</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setStep("credentials")}
              className="items-center"
            >
              <Text className="text-xs text-gray-500">Back to sign in</Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

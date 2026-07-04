import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner-native";
import { Check } from "lucide-react-native";
import {
  sendOtp,
  verifyOtp,
  completeRegistration,
  getSignupCountries,
} from "@finsaint/core";
import {
  registerStep1Schema,
  otpSchema,
  completeRegistrationSchema,
  type RegisterStep1Input,
  type OtpInput,
  type CompleteRegistrationInput,
} from "@finsaint/core/schemas";
import type { Country } from "@finsaint/core";
import { SafeAreaView } from "react-native-safe-area-context";

type Step = 1 | 2 | 3 | 4;

const inputStyle =
  "h-11 px-3 border border-gray-200 rounded-md text-sm text-black bg-white";
const inputErrorStyle =
  "h-11 px-3 border border-red-500 rounded-md text-sm text-black bg-white";
const btnStyle =
  "h-11 rounded-md bg-black items-center justify-center mt-2";
const outlineBtnStyle =
  "h-11 rounded-md border border-gray-200 items-center justify-center mt-2";

function StepDot({ num, current }: { num: number; current: Step }) {
  const done = current > num;
  const active = current === num;
  return (
    <View
      className={`w-7 h-7 rounded-full items-center justify-center border ${
        done ? "bg-black border-black" : active ? "border-black" : "border-gray-200"
      }`}
    >
      {done ? (
        <Check size={14} color="#fff" />
      ) : (
        <Text
          className={`text-xs font-medium ${active ? "text-black" : "text-gray-400"}`}
        >
          {num}
        </Text>
      )}
    </View>
  );
}

function PasswordStrengthBar({ password }: { password: string }) {
  const checks = [
    { label: "8–15 chars", pass: password.length >= 8 && password.length <= 15 },
    { label: "Uppercase", pass: /[A-Z]/.test(password) },
    { label: "Lowercase", pass: /[a-z]/.test(password) },
    { label: "Number", pass: /[0-9]/.test(password) },
    { label: "Special", pass: /[^A-Za-z0-9]/.test(password) },
  ];
  const passed = checks.filter((c) => c.pass).length;

  if (!password) return null;

  return (
    <View className="mt-2 space-y-2">
      <View className="h-1 bg-gray-100 rounded-full overflow-hidden">
        <View
          className={`h-full rounded-full ${
            passed === 5 ? "bg-green-600" : passed >= 3 ? "bg-yellow-500" : "bg-red-500"
          }`}
          style={{ width: `${(passed / 5) * 100}%` }}
        />
      </View>
      <View className="flex-row flex-wrap gap-2 mt-1">
        {checks.map((c) => (
          <Text
            key={c.label}
            className={`text-[10px] ${c.pass ? "text-green-600" : "text-gray-400"}`}
          >
            {c.pass ? "✓" : "○"} {c.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function RegisterScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [uniqueKey, setUniqueKey] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const step1Form = useForm<RegisterStep1Input>({
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { account_type: "personal", method: "email" },
  });
  const step2Form = useForm<OtpInput>({ resolver: zodResolver(otpSchema) });
  const step3Form = useForm<CompleteRegistrationInput>({
    resolver: zodResolver(completeRegistrationSchema),
  });

  const watchedPassword = step3Form.watch("password") ?? "";
  const method = step1Form.watch("method");
  const accountType = step1Form.watch("account_type");

  useEffect(() => {
    getSignupCountries()
      .then((r) => setCountries(r.data ?? []))
      .catch(() => {});
  }, []);

  const onStep1 = async (data: RegisterStep1Input) => {
    setIsLoading(true);
    try {
      const otpPayload: Parameters<typeof sendOtp>[0] = {
        method: data.method,
        f_name: data.f_name,
        l_name: data.l_name,
        account_type: data.account_type,
        country: data.country,
      };
      if (data.country_code) otpPayload.country_code = data.country_code;
      if (data.method === "email" && data.email) otpPayload.email = data.email;
      if (data.method !== "email" && data.whatsapp_no) otpPayload.whatsapp_no = data.whatsapp_no;
      const res = await sendOtp(otpPayload);
      setUniqueKey(res.data.unique_key);
      setStep(2);
      toast.success("Verification code sent!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setIsLoading(false);
    }
  };

  const onStep2 = async (data: OtpInput) => {
    setIsLoading(true);
    try {
      await verifyOtp({
        unique_key: uniqueKey,
        method: step1Form.getValues("method"),
        otp: data.otp,
      });
      setStep(3);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setIsLoading(false);
    }
  };

  const onStep3 = async (data: CompleteRegistrationInput) => {
    setIsLoading(true);
    try {
      await completeRegistration({
        unique_key: uniqueKey,
        password: data.password,
        password_confirmation: data.password_confirmation,
        device_name: Platform.OS,
      });
      setStep(4);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-6 py-8"
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand */}
          <View className="mb-6">
            <Text className="text-2xl font-semibold text-black tracking-tight">
              Finsaint
            </Text>
            <Text className="mt-1 text-sm text-gray-500">Create your account</Text>
          </View>

          {/* Step indicator */}
          <View className="flex-row items-center mb-8">
            {[1, 2, 3, 4].map((n, i) => (
              <View key={n} className="flex-row items-center flex-1">
                <StepDot num={n} current={step} />
                {i < 3 && (
                  <View
                    className={`flex-1 h-px mx-1 ${
                      step > n ? "bg-black" : "bg-gray-200"
                    }`}
                  />
                )}
              </View>
            ))}
          </View>

          {/* Step 1 */}
          {step === 1 && (
            <View className="space-y-4">
              {/* Account type */}
              <View className="space-y-1.5">
                <Text className="text-xs font-medium text-black">Account type</Text>
                <View className="flex-row gap-2">
                  {(["personal", "business"] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      onPress={() => step1Form.setValue("account_type", t)}
                      className={`flex-1 h-10 rounded-md border items-center justify-center ${
                        accountType === t
                          ? "bg-black border-black"
                          : "border-gray-200"
                      }`}
                    >
                      <Text
                        className={`text-sm font-medium capitalize ${
                          accountType === t ? "text-white" : "text-gray-500"
                        }`}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Name */}
              <View className="flex-row gap-2">
                <View className="flex-1 space-y-1.5">
                  <Text className="text-xs font-medium text-black">First name</Text>
                  <Controller
                    control={step1Form.control}
                    name="f_name"
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        placeholder="John"
                        className={step1Form.formState.errors.f_name ? inputErrorStyle : inputStyle}
                        placeholderTextColor="#a3a3a3"
                      />
                    )}
                  />
                  {step1Form.formState.errors.f_name && (
                    <Text className="text-xs text-red-500">
                      {step1Form.formState.errors.f_name.message}
                    </Text>
                  )}
                </View>
                <View className="flex-1 space-y-1.5">
                  <Text className="text-xs font-medium text-black">Last name</Text>
                  <Controller
                    control={step1Form.control}
                    name="l_name"
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        placeholder="Doe"
                        className={step1Form.formState.errors.l_name ? inputErrorStyle : inputStyle}
                        placeholderTextColor="#a3a3a3"
                      />
                    )}
                  />
                  {step1Form.formState.errors.l_name && (
                    <Text className="text-xs text-red-500">
                      {step1Form.formState.errors.l_name.message}
                    </Text>
                  )}
                </View>
              </View>

              {/* Country - simple text input on mobile */}
              <View className="space-y-1.5">
                <Text className="text-xs font-medium text-black">Country code (e.g. US)</Text>
                <Controller
                  control={step1Form.control}
                  name="country"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="US"
                      autoCapitalize="characters"
                      maxLength={3}
                      className={step1Form.formState.errors.country ? inputErrorStyle : inputStyle}
                      placeholderTextColor="#a3a3a3"
                    />
                  )}
                />
                {step1Form.formState.errors.country && (
                  <Text className="text-xs text-red-500">
                    {step1Form.formState.errors.country.message}
                  </Text>
                )}
              </View>

              {/* Contact method */}
              <View className="space-y-1.5">
                <Text className="text-xs font-medium text-black">Contact method</Text>
                <View className="flex-row gap-2">
                  {(["email", "whatsapp"] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => step1Form.setValue("method", m)}
                      className={`flex-1 h-10 rounded-md border items-center justify-center ${
                        method === m ? "bg-black border-black" : "border-gray-200"
                      }`}
                    >
                      <Text
                        className={`text-sm font-medium ${
                          method === m ? "text-white" : "text-gray-500"
                        }`}
                      >
                        {m === "email" ? "Email" : "WhatsApp"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {method === "email" ? (
                <View className="space-y-1.5">
                  <Text className="text-xs font-medium text-black">Email address</Text>
                  <Controller
                    control={step1Form.control}
                    name="email"
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        placeholder="you@example.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        className={step1Form.formState.errors.email ? inputErrorStyle : inputStyle}
                        placeholderTextColor="#a3a3a3"
                      />
                    )}
                  />
                  {step1Form.formState.errors.email && (
                    <Text className="text-xs text-red-500">
                      {step1Form.formState.errors.email.message}
                    </Text>
                  )}
                </View>
              ) : (
                <View className="flex-row gap-2">
                  <View className="w-20 space-y-1.5">
                    <Text className="text-xs font-medium text-black">Code</Text>
                    <Controller
                      control={step1Form.control}
                      name="country_code"
                      render={({ field: { onChange, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          placeholder="+1"
                          keyboardType="phone-pad"
                          className={inputStyle}
                          placeholderTextColor="#a3a3a3"
                        />
                      )}
                    />
                  </View>
                  <View className="flex-1 space-y-1.5">
                    <Text className="text-xs font-medium text-black">WhatsApp number</Text>
                    <Controller
                      control={step1Form.control}
                      name="whatsapp_no"
                      render={({ field: { onChange, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          placeholder="5001234567"
                          keyboardType="phone-pad"
                          className={inputStyle}
                          placeholderTextColor="#a3a3a3"
                        />
                      )}
                    />
                  </View>
                </View>
              )}

              <TouchableOpacity
                onPress={step1Form.handleSubmit(onStep1)}
                disabled={isLoading}
                className={btnStyle}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text className="text-white text-sm font-medium">Continue</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push("/(auth)/login")}
                className="items-center mt-3"
              >
                <Text className="text-xs text-gray-500">
                  Already have an account?{" "}
                  <Text className="text-black">Sign in</Text>
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Step 2 - OTP */}
          {step === 2 && (
            <View className="space-y-4">
              <Text className="text-sm font-medium text-black">
                Enter verification code
              </Text>
              <Text className="text-xs text-gray-500">
                We sent a 4-digit code to your{" "}
                {step1Form.getValues("method") === "email"
                  ? step1Form.getValues("email")
                  : step1Form.getValues("whatsapp_no")}
              </Text>

              <Controller
                control={step2Form.control}
                name="otp"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={(v) => onChange(v.replace(/\D/g, "").slice(0, 4))}
                    placeholder="0000"
                    keyboardType="number-pad"
                    maxLength={4}
                    className="h-14 px-4 text-center text-2xl tracking-widest border border-gray-200 rounded-md text-black bg-white"
                    placeholderTextColor="#a3a3a3"
                  />
                )}
              />
              {step2Form.formState.errors.otp && (
                <Text className="text-xs text-red-500 text-center">
                  {step2Form.formState.errors.otp.message}
                </Text>
              )}

              <TouchableOpacity
                onPress={step2Form.handleSubmit(onStep2)}
                disabled={isLoading}
                className={btnStyle}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text className="text-white text-sm font-medium">Verify</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStep(1)} className="items-center mt-2">
                <Text className="text-xs text-gray-500">Go back</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Step 3 - Password */}
          {step === 3 && (
            <View className="space-y-4">
              <Text className="text-sm font-medium text-black">Create password</Text>

              <View className="space-y-1.5">
                <Text className="text-xs font-medium text-black">Password</Text>
                <Controller
                  control={step3Form.control}
                  name="password"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="••••••••"
                      secureTextEntry
                      autoComplete="new-password"
                      className={step3Form.formState.errors.password ? inputErrorStyle : inputStyle}
                      placeholderTextColor="#a3a3a3"
                    />
                  )}
                />
                {step3Form.formState.errors.password && (
                  <Text className="text-xs text-red-500">
                    {step3Form.formState.errors.password.message}
                  </Text>
                )}
                <PasswordStrengthBar password={watchedPassword} />
              </View>

              <View className="space-y-1.5">
                <Text className="text-xs font-medium text-black">Confirm password</Text>
                <Controller
                  control={step3Form.control}
                  name="password_confirmation"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="••••••••"
                      secureTextEntry
                      autoComplete="new-password"
                      className={
                        step3Form.formState.errors.password_confirmation
                          ? inputErrorStyle
                          : inputStyle
                      }
                      placeholderTextColor="#a3a3a3"
                    />
                  )}
                />
                {step3Form.formState.errors.password_confirmation && (
                  <Text className="text-xs text-red-500">
                    {step3Form.formState.errors.password_confirmation.message}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                onPress={step3Form.handleSubmit(onStep3)}
                disabled={isLoading}
                className={btnStyle}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text className="text-white text-sm font-medium">Create account</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Step 4 - Success */}
          {step === 4 && (
            <View className="items-center space-y-4 py-8">
              <View className="w-12 h-12 rounded-full bg-black items-center justify-center">
                <Check size={24} color="white" />
              </View>
              <Text className="text-base font-semibold text-black">Account created!</Text>
              <Text className="text-sm text-gray-500 text-center">
                Your account has been created successfully.
              </Text>
              <TouchableOpacity
                onPress={() => router.replace("/(auth)/login")}
                className="w-full h-11 rounded-md bg-black items-center justify-center mt-4"
              >
                <Text className="text-white text-sm font-medium">Sign in</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

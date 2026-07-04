import { Redirect } from "expo-router";
import { useAuth } from "@finsaint/auth/context";

export default function IndexPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null; // Expo splash screen shows

  return <Redirect href={isAuthenticated ? "/(tabs)/balance" : "/(auth)/login"} />;
}

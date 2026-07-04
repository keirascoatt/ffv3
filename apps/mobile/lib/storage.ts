import * as SecureStore from "expo-secure-store";
import type { TokenStorage } from "@finsaint/auth/storage";

/**
 * Expo SecureStore-based token storage
 * Uses hardware-backed secure enclave on iOS/Android
 */
export class ExpoSecureStorage implements TokenStorage {
  async get(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  }

  async set(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  async remove(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key);
  }

  async clear(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync("finsaint_token"),
      SecureStore.deleteItemAsync("finsaint_temp_token"),
    ]);
  }
}

/**
 * Platform-aware secure token storage
 *
 * Web: httpOnly cookie (set by Next.js server action) or sessionStorage
 * Native: expo-secure-store (hardware-backed)
 *
 * Import the platform-specific implementation:
 *   - apps/web  → uses cookie/session storage via server actions
 *   - apps/mobile → uses expo-secure-store
 */

export const TOKEN_KEY = "finsaint_token";
export const TEMP_TOKEN_KEY = "finsaint_temp_token";

export interface TokenStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
}

/** In-memory storage (fallback for SSR / tests) */
export class MemoryStorage implements TokenStorage {
  private store = new Map<string, string>();

  async get(key: string) {
    return this.store.get(key) ?? null;
  }

  async set(key: string, value: string) {
    this.store.set(key, value);
  }

  async remove(key: string) {
    this.store.delete(key);
  }

  async clear() {
    this.store.clear();
  }
}

/** Web localStorage-based storage (NOT for sensitive tokens — use httpOnly cookies) */
export class WebStorage implements TokenStorage {
  constructor(private readonly storage = globalThis.localStorage) {}

  async get(key: string) {
    return this.storage.getItem(key);
  }

  async set(key: string, value: string) {
    this.storage.setItem(key, value);
  }

  async remove(key: string) {
    this.storage.removeItem(key);
  }

  async clear() {
    this.storage.removeItem(TOKEN_KEY);
    this.storage.removeItem(TEMP_TOKEN_KEY);
  }
}

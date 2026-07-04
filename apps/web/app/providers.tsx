"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { AuthProvider } from "@finsaint/auth/context";
import type { TokenStorage } from "@finsaint/auth/storage";
import { WebStorage } from "@finsaint/auth/storage";

/**
 * Cookie-aware storage wrapper for web.
 * Stores the token in localStorage AND sets a lightweight
 * indicator cookie so the Next.js middleware can gate routes
 * server-side without reading localStorage.
 */
class WebCookieStorage implements TokenStorage {
  private inner: WebStorage;

  constructor() {
    this.inner = new WebStorage();
  }

  async get(key: string) {
    return this.inner.get(key);
  }

  async set(key: string, value: string) {
    await this.inner.set(key, value);
    // Set indicator cookie for middleware (not httpOnly — client-writable)
    document.cookie = `fs_auth=1; path=/; SameSite=Lax; max-age=2592000`;
  }

  async remove(key: string) {
    await this.inner.remove(key);
  }

  async clear() {
    await this.inner.clear();
    // Clear auth cookie
    document.cookie = "fs_auth=; path=/; max-age=0";
  }
}

const storage: TokenStorage =
  typeof window !== "undefined"
    ? new WebCookieStorage()
    : { get: async () => null, set: async () => {}, remove: async () => {}, clear: async () => {} };

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            gcTime: 5 * 60 * 1000,
            retry: (failureCount, error) => {
              if (
                error instanceof Error &&
                "status" in error &&
                [401, 403].includes(error.status as number)
              ) {
                return false;
              }
              return failureCount < 2;
            },
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        storage={storage}
        onLogout={() => {
          queryClient.clear();
          window.location.href = "/login";
        }}
      >
        {children}
      </AuthProvider>
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}

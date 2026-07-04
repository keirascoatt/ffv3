import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { Providers } from "./providers";
import { DebugOverlay } from "@/components/debug-overlay";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Finsaint",
    template: "%s | Finsaint",
  },
  description: "Finsaint financial platform",
  robots: { index: false, follow: false }, // private app
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <DebugOverlay />
          <Toaster
            position="top-right"
            toastOptions={{
              classNames: {
                toast:
                  "font-sans text-sm border border-border bg-background text-foreground shadow-sm",
                error: "border-destructive text-destructive",
                success: "border-border",
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}

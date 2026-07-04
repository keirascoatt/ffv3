import type { Config } from "tailwindcss";

// Finsaint Design System — Minimalist Black & White
export const finsaintTheme = {
  colors: {
    // Core palette
    background: "#FFFFFF",
    foreground: "#000000",
    // Card / surface
    card: "#FFFFFF",
    "card-foreground": "#000000",
    // Borders
    border: "#E5E5E5",
    input: "#E5E5E5",
    ring: "#000000",
    // Muted
    muted: "#F5F5F5",
    "muted-foreground": "#737373",
    // Accent
    accent: "#F5F5F5",
    "accent-foreground": "#000000",
    // Primary action — black
    primary: "#000000",
    "primary-foreground": "#FFFFFF",
    // Secondary
    secondary: "#F5F5F5",
    "secondary-foreground": "#000000",
    // Destructive / error
    destructive: "#DC2626",
    "destructive-foreground": "#FFFFFF",
    // Status colors (minimal use)
    success: "#16A34A",
    warning: "#D97706",
    info: "#2563EB",
  },
  borderRadius: {
    sm: "4px",
    DEFAULT: "6px",
    md: "8px",
    lg: "12px",
    xl: "16px",
    full: "9999px",
  },
  fontFamily: {
    sans: [
      "Inter",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "sans-serif",
    ],
    mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
  },
};

export const sharedConfig: Partial<Config> = {
  theme: {
    extend: {
      colors: finsaintTheme.colors,
      borderRadius: finsaintTheme.borderRadius,
      fontFamily: finsaintTheme.fontFamily,
      keyframes: {
        shimmer: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
      },
      animation: {
        shimmer: "shimmer 2s ease-in-out infinite",
        "fade-in": "fade-in 0.2s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
      },
    },
  },
};

import { sharedConfig } from "@finsaint/tailwind-config";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const config = {
  ...sharedConfig,
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: sharedConfig.theme,
  plugins: [],
};

export default config;

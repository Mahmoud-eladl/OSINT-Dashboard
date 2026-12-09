import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        mol: {
          maroon: "#8A1538",
          maroonDark: "#6E102C",
          maroonSubtle: "#F9F1F3",
          container: "#F4F5F7",
          surface: "#FFFFFF",
          border: "#E2E5E9",
          charcoal: "#2C3036",
          muted: "#5E646E",
        },
      },
      fontFamily: {
        sans: [
          '"IBM Plex Sans Arabic"',
          '"Noto Sans Arabic"',
          '"Segoe UI"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          '"IBM Plex Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;

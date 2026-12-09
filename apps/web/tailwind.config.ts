import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        mol: {
          maroon: "#8A1538",
          maroonDark: "#70102d",
          container: "#f2f3f5",
          charcoal: "#4a4f54",
        },
      },
    },
  },
  plugins: [],
};

export default config;

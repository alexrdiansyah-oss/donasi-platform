import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F5F3EE",
        "paper-dim": "#EAE6DB",
        ink: "#221F1B",
        "ink-soft": "#5C564C",
        stamp: "#C1392B",
        "stamp-dark": "#9C2C1F",
        cash: "#2E6E4E",
        "cash-light": "#E4EFE8",
        line: "#A39C8C",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        "dotted-line":
          "repeating-linear-gradient(90deg, #A39C8C 0, #A39C8C 6px, transparent 6px, transparent 14px)",
      },
    },
  },
  plugins: [],
};
export default config;

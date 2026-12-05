import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";
import plugin from "tailwindcss/plugin";
import { channel, surfaceVar, themeVariables } from "./theme/palette";

const vars = themeVariables();

const config: Config = {
  // The <html> class is set before paint from the saved choice or the system
  // setting (src/components/theme/theme-script.tsx).
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Clay design system (DESIGN.md, from getdesign.md), in light and dark.
      // Every palette is CSS variables from theme/palette.ts, with separate
      // background, text and line channels so one class reads right in both
      // modes. `brand` runs mint -> Clay deep teal -> near-black ink, and
      // `gray` is a warm neutral ramp, as Clay never uses cool greys.
      colors: {
        ...channel("line"),
        clay: {
          canvas: surfaceVar("clay-canvas"),
          "surface-soft": surfaceVar("clay-surface-soft"),
          "surface-card": surfaceVar("clay-surface-card"),
          "surface-strong": surfaceVar("clay-surface-strong"),
          // Saturated card colours stay the same at night; text on them
          // uses clay-ink, which doesn't flip.
          ink: "#0a0a0a",
          pink: "#ff4d8b",
          teal: "#1a3a3a",
          lavender: "#b8a4ed",
          peach: "#ffb084",
          ochre: "#e8b94a",
          mint: "#a4d4c5",
          coral: "#ff6b5a",
        },
      },
      backgroundColor: {
        ...channel("bg"),
        // bg-white is a raised surface: white by day, a step above the page
        // at night. text-white stays white.
        white: surfaceVar("surface"),
      },
      textColor: channel("text"),
      ringOffsetColor: {
        DEFAULT: "rgb(var(--clay-canvas))",
      },
      // Clay radii: 12px buttons and inputs, 16px cards, 24px feature cards.
      borderRadius: {
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.75rem",
        lg: "1rem",
        xl: "1.5rem",
        "2xl": "2rem",
      },
      // Clay sets display type at weight 500 with tight negative tracking.
      letterSpacing: {
        display: "-0.035em",
      },
      keyframes: {
        rise: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        rise: "rise 0.5s ease-out both",
      },
    },
  },
  plugins: [
    typography,
    plugin(({ addBase }) => {
      addBase({
        ":root": vars.light,
        ".dark": { ...vars.dark, colorScheme: "dark" },
      });
    }),
  ],
};

export default config;

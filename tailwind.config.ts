import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Clay design system (DESIGN.md, from getdesign.md). Remapping the
      // existing scales restyles every page without touching class names:
      // `brand` runs mint -> Clay deep teal -> near-black ink, and `gray` is a
      // warm neutral ramp, as Clay never uses cool greys.
      colors: {
        brand: {
          50: "#f1f8f5",
          100: "#e0efe9",
          200: "#c4e2d7",
          300: "#a4d4c5", // Clay mint
          400: "#5f9a90",
          500: "#2f6b66",
          600: "#1a3a3a", // Clay teal: primary buttons and links
          700: "#0f2828",
          800: "#0a1a1a", // Clay surface-dark
          900: "#081414",
          950: "#050d0d",
        },
        gray: {
          50: "#faf5e8", // surface-soft
          100: "#f5f0e0", // surface-card
          200: "#ebe6d6", // surface-strong, hairlines
          300: "#d9d3c3",
          400: "#9a958a", // muted-soft
          500: "#6a665e", // muted
          600: "#4a4740",
          700: "#3a3a3a", // body
          800: "#1f1f1f",
          900: "#1a1a1a", // body-strong
          950: "#0a0a0a", // ink
        },
        clay: {
          canvas: "#fffaf0",
          "surface-soft": "#faf5e8",
          "surface-card": "#f5f0e0",
          "surface-strong": "#ebe6d6",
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
  plugins: [typography],
};

export default config;

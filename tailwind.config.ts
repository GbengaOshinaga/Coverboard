import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

// The tokens in DESIGN.md, by name. Keep the two in agreement. Use these names
// (bg-mist, text-stone, text-short) rather than Tailwind's own palettes.
const tokens = {
  // Surfaces
  linen: "#F3F0E8", // marketing canvas, never the app
  paper: "#FFFFFF", // app canvas, and cards on linen
  mist: "#F7F6F2", // app soft bands, hovers, table heads
  sand: "#EBE7DF", // quiet bands, disabled fills, chart tracks
  harbour: { DEFAULT: "#1B2430", muted: "#9AA3B0" }, // footer, featured plan
  // Ink
  ink: "#1C1C19",
  slate: "#3F3F3A",
  stone: "#6A6A64",
  pebble: "#9A978E",
  flax: "#DDD8CE", // hairlines on linen
  line: "#E6E4DC", // hairlines in the app
  // Brand. On linen, text and links use brand-pressed for contrast.
  brand: { DEFAULT: "#0E7C74", pressed: "#0B5F59", wash: "#EAF7F5" },
  // Status. Always with a text label.
  available: { DEFAULT: "#1B7A33", wash: "#E8F7EB" },
  leave: { DEFAULT: "#4A5D8F", wash: "#EBEEF6" },
  sick: { DEFAULT: "#9B2C2C", wash: "#F8E8E8" }, // a person or their absence
  short: { DEFAULT: "#B42318", wash: "#FDECEC" }, // a shift below minimum; errors
  rest: { DEFAULT: "#8A5A10", wash: "#F8F0D8" }, // the 11-hour rule; cautions
  pending: { DEFAULT: "#8A5A10", wash: "#F8F0D8" }, // waiting for an answer
};

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: tokens,
      // New names here also need adding to src/lib/utils.ts, or cn() will
      // mistake them for text colours.
      fontSize: {
        "display-xl": ["64px", { lineHeight: "1.05", letterSpacing: "-1.6px", fontWeight: "600" }],
        "display-lg": ["48px", { lineHeight: "1.1", letterSpacing: "-1.2px", fontWeight: "600" }],
        "display-md": ["36px", { lineHeight: "1.15", letterSpacing: "-0.8px", fontWeight: "600" }],
        headline: ["28px", { lineHeight: "1.25", letterSpacing: "-0.4px", fontWeight: "600" }],
        title: ["20px", { lineHeight: "1.35", letterSpacing: "-0.2px", fontWeight: "600" }],
        "title-sm": ["16px", { lineHeight: "1.4", fontWeight: "600" }],
        "body-lg": ["18px", { lineHeight: "1.55" }],
        caption: ["13px", { lineHeight: "1.4", fontWeight: "500" }],
        eyebrow: ["13px", { lineHeight: "1.3", letterSpacing: "0.04em", fontWeight: "600" }],
        button: ["15px", { lineHeight: "1.2", fontWeight: "600" }],
        // The scale stops at 13px, so text-xs is caption size at body weight.
        xs: ["13px", { lineHeight: "1.4" }],
      },
      borderRadius: {
        sm: "6px", // rota cells
        DEFAULT: "4px",
        md: "8px", // buttons, inputs
        lg: "12px", // cards
        xl: "16px", // product mockups
      },
      boxShadow: {
        quiet: "0 1px 2px rgba(28,28,25,0.06)", // popovers, sticky toolbars
        raised: "0 8px 24px rgba(28,28,25,0.10)", // modals, the mobile drawer
      },
      keyframes: {
        rise: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        // Ask Coverboard: each piece of an answer as it arrives. Short, as it
        // happens on every answer (interfaces.dev cheat sheet: keep frequent
        // motion fast).
        "answer-in": {
          from: { opacity: "0", transform: "translateY(8px)", filter: "blur(4px)" },
          to: { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        // Swapping one icon for another (send ↔ stop).
        "icon-in": {
          from: { opacity: "0", transform: "scale(0.25)", filter: "blur(4px)" },
          to: { opacity: "1", transform: "scale(1)", filter: "blur(0)" },
        },
      },
      animation: {
        rise: "rise 0.5s ease-out both",
        "answer-in": "answer-in 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94) both",
        "icon-in": "icon-in 150ms ease-out both",
      },
      typography: {
        DEFAULT: {
          css: {
            "--tw-prose-body": tokens.slate,
            "--tw-prose-headings": tokens.ink,
            "--tw-prose-lead": tokens.slate,
            "--tw-prose-links": tokens.brand.pressed,
            "--tw-prose-bold": tokens.ink,
            "--tw-prose-counters": tokens.stone,
            "--tw-prose-bullets": tokens.pebble,
            "--tw-prose-hr": tokens.flax,
            "--tw-prose-quotes": tokens.ink,
            "--tw-prose-quote-borders": tokens.flax,
            "--tw-prose-captions": tokens.stone,
            "--tw-prose-code": tokens.ink,
            "--tw-prose-th-borders": tokens.flax,
            "--tw-prose-td-borders": tokens.flax,
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;

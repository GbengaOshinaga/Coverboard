// Coverboard's colours for light and dark mode (Clay, see DESIGN.md).
//
// Every palette is a set of CSS variables, so the same class works in both
// modes: `.dark` on <html> swaps the values. One Tailwind colour does
// different jobs (`bg-brand-600 text-white` is a button, `text-brand-600` on
// its own is a link), so each palette has three channels that flip
// differently in the dark:
//
//   bg    backgrounds. Light tints (50-300) become dark tints. Fills from 400
//         up stay put, so white text on a button keeps its contrast.
//   text  text. Dark text (500-950) becomes light, and 600 lifts to a lighter
//         shade so links and warnings read on a dark page.
//   line  borders, rings, dividers, gradients, icon fills: dark hairlines,
//         lighter accents.
//
// Light values are exactly what the classes meant before dark mode existed.

import colors from "tailwindcss/colors";

export const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const;
type Shade = (typeof SHADES)[number];
type Scale = Record<Shade, string>;
type Channel = "bg" | "text" | "line";

/** The dark page itself (Clay canvas, at night). */
const NIGHT = "#141310";

// Clay's warm neutrals (DESIGN.md). Clay never uses cool greys.
const gray: Scale = {
  50: "#faf5e8", 100: "#f5f0e0", 200: "#ebe6d6", 300: "#d9d3c3", 400: "#9a958a", 500: "#6a665e",
  600: "#4a4740", 700: "#3a3a3a", 800: "#1f1f1f", 900: "#1a1a1a", 950: "#0a0a0a",
};

// Mint, through Clay deep teal (600), to near-black.
const brand: Scale = {
  50: "#f1f8f5", 100: "#e0efe9", 200: "#c4e2d7", 300: "#a4d4c5", 400: "#5f9a90", 500: "#2f6b66",
  600: "#1a3a3a", 700: "#0f2828", 800: "#0a1a1a", 900: "#081414", 950: "#050d0d",
};

const grayDark: Record<Channel, Scale> = {
  // 50-300 sit just above the page, as Clay's cream surfaces do by day.
  // 700-950 stay dark: they are fills under white text (overlays, chips).
  bg: {
    50: "#24221d", 100: "#2a2722", 200: "#34302a", 300: "#423d35", 400: "#57524a", 500: "#6f6a60",
    600: "#8a857a", 700: "#4a453d", 800: "#36322b", 900: "#2a2722", 950: "#1f1d19",
  },
  text: {
    50: "#24221d", 100: "#2f2b25", 200: "#3d3830", 300: "#57524a", 400: "#7d786d", 500: "#a29d92",
    600: "#bab5aa", 700: "#d6d1c6", 800: "#e6e1d6", 900: "#f0ece2", 950: "#faf6ec",
  },
  line: {
    50: "#24221d", 100: "#2a2722", 200: "#34302a", 300: "#45403a", 400: "#6f6a60", 500: "#9a958a",
    600: "#b5b0a5", 700: "#d6d1c6", 800: "#e6e1d6", 900: "#f0ece2", 950: "#faf6ec",
  },
};

const brandDark: Record<Channel, Scale> = {
  // 600 is the primary button: #2f6b66 keeps white text above 6:1.
  bg: {
    50: "#15241f", 100: "#1a2f2a", 200: "#22403a", 300: "#2f6b66", 400: "#3d8a80", 500: "#357a72",
    600: "#2f6b66", 700: "#357a72", 800: "#0f2828", 900: "#0a1a1a", 950: "#050d0d",
  },
  // Links and labels in Clay mint.
  text: {
    50: "#f1f8f5", 100: "#e0efe9", 200: "#c4e2d7", 300: "#a4d4c5", 400: "#8fc9ba", 500: "#a4d4c5",
    600: "#a4d4c5", 700: "#c4e2d7", 800: "#e0efe9", 900: "#f1f8f5", 950: "#f1f8f5",
  },
  line: {
    50: "#15241f", 100: "#1a2f2a", 200: "#22403a", 300: "#2f6b66", 400: "#5f9a90", 500: "#7fbfb0",
    600: "#8fc9ba", 700: "#a4d4c5", 800: "#c4e2d7", 900: "#e0efe9", 950: "#f1f8f5",
  },
};

/** Status colours: Tailwind's own, flipped by rule rather than by hand. */
const STATUS = ["red", "amber", "emerald", "green", "yellow", "orange", "blue", "purple", "violet"] as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `t` of `a` over `b`, as a hex colour. */
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x * t + y * (1 - t)).toString(16).padStart(2, "0");
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`;
}

function statusDark(t: Scale): Record<Channel, Scale> {
  return {
    // Alert boxes (bg-red-50) become a low glow of the colour on the page.
    bg: {
      50: mix(t[900], NIGHT, 0.3), 100: mix(t[900], NIGHT, 0.45), 200: mix(t[800], NIGHT, 0.55),
      300: mix(t[700], NIGHT, 0.7), 400: t[400], 500: t[500], 600: t[600], 700: t[700],
      800: t[800], 900: t[900], 950: t[950],
    },
    // Dark text (text-red-700 in an alert) turns into the light end.
    text: {
      50: t[50], 100: t[100], 200: t[200], 300: t[300], 400: t[300], 500: t[400], 600: t[400],
      700: t[300], 800: t[200], 900: t[100], 950: t[50],
    },
    line: {
      50: mix(t[900], NIGHT, 0.35), 100: mix(t[900], NIGHT, 0.5), 200: mix(t[800], NIGHT, 0.6),
      300: mix(t[700], NIGHT, 0.75), 400: t[500], 500: t[500], 600: t[500], 700: t[400],
      800: t[300], 900: t[200], 950: t[100],
    },
  };
}

type Palette = { light: Scale; dark: Record<Channel, Scale> };

export const PALETTES: Record<string, Palette> = {
  gray: { light: gray, dark: grayDark },
  brand: { light: brand, dark: brandDark },
  ...Object.fromEntries(
    STATUS.map((name) => {
      const scale = colors[name] as Scale;
      return [name, { light: scale, dark: statusDark(scale) }];
    })
  ),
};

/** Single-value tokens: [light, dark]. */
export const SURFACES: Record<string, [string, string]> = {
  // bg-white: cards, inputs and dialogs, raised a step above the page.
  surface: ["#ffffff", "#1f1d19"],
  "clay-canvas": ["#fffaf0", NIGHT],
  "clay-surface-soft": ["#faf5e8", "#1b1a16"],
  "clay-surface-card": ["#f5f0e0", "#24221d"],
  "clay-surface-strong": ["#ebe6d6", "#2f2b25"],
};

const rgb = (hex: string) => hexToRgb(hex).join(" ");

/** The CSS variables for :root (light) and .dark. */
export function themeVariables() {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [name, p] of Object.entries(PALETTES)) {
    for (const shade of SHADES) {
      for (const channel of ["bg", "text", "line"] as const) {
        light[`--${channel}-${name}-${shade}`] = rgb(p.light[shade]);
        dark[`--${channel}-${name}-${shade}`] = rgb(p.dark[channel][shade]);
      }
    }
  }
  for (const [name, [l, d]] of Object.entries(SURFACES)) {
    light[`--${name}`] = rgb(l);
    dark[`--${name}`] = rgb(d);
  }
  return { light, dark };
}

/** Tailwind colour values for one channel: rgb(var(--bg-red-50) / <alpha-value>). */
export function channel(c: Channel) {
  return Object.fromEntries(
    Object.keys(PALETTES).map((name) => [
      name,
      Object.fromEntries(SHADES.map((s) => [s, `rgb(var(--${c}-${name}-${s}) / <alpha-value>)`])),
    ])
  );
}

export const surfaceVar = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

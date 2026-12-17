---
version: alpha
name: Coverboard
description: "A warm, practical design system for Coverboard, a UK leave, absence and shift-cover tool for care and hospitality managers. Marketing sits on a soft linen canvas with white product cards and a single Coverboard Teal accent, in the spirit of a calm Intercom-like publication. The app is a clean, scheduling-first surface in the spirit of Cal.com: white canvas, tight hairlines, and status colour that tells you at a glance who is free, who is off, and which shift is short. Typography is Inter throughout, already in use on coverboard.io."
source: "Original Coverboard system, inspired by the Intercom and Cal.com DESIGN.md files in VoltAgent/awesome-design-md (getdesign.md). Not a copy of either brand. Coverboard Teal #0E7C74 is the brand colour: calm and caring for care settings, and distinct from the blue-heavy HR and rota market. The logo should be recoloured to this teal."

colors:
  linen: "#F3F0E8"
  paper: "#FFFFFF"
  mist: "#F7F6F2"
  sand: "#EBE7DF"
  ink: "#1C1C19"
  slate: "#3F3F3A"
  stone: "#6A6A64"
  pebble: "#9A978E"
  flax: "#DDD8CE"
  line: "#E6E4DC"
  harbour: "#1B2430"
  harbour-muted: "#9AA3B0"
  on-dark: "#FFFFFF"
  brand: "#0E7C74"
  brand-pressed: "#0B5F59"
  brand-wash: "#EAF7F5"
  on-brand: "#FFFFFF"
  available: "#1B7A33"
  available-wash: "#E8F7EB"
  leave: "#4A5D8F"
  leave-wash: "#EBEEF6"
  sick: "#9B2C2C"
  sick-wash: "#F8E8E8"
  short: "#B42318"
  short-wash: "#FDECEC"
  rest: "#8A5A10"
  rest-wash: "#F8F0D8"
  pending: "#8A5A10"
  pending-wash: "#F8F0D8"
  focus-ring: "#0E7C74"

typography:
  display-xl:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -1.6px
  display-lg:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 1.10
    letterSpacing: -1.2px
  display-md:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.8px
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.4px
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.2px
  title-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.40
    letterSpacing: 0
  body-lg:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  body-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.50
    letterSpacing: 0
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.40
    letterSpacing: 0
  eyebrow:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.30
    letterSpacing: 0.04em
  button:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.20
    letterSpacing: 0
  button-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.20
    letterSpacing: 0
  nav:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.40
    letterSpacing: 0
  mono-figure:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.30
    letterSpacing: 0
    fontVariantNumeric: tabular-nums

rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  pill: 9999px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 96px

components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 12px 20px
    height: 44px
  button-primary-pressed:
    backgroundColor: "{colors.brand-pressed}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 12px 20px
    height: 44px
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.slate}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 12px 16px
  button-destructive:
    backgroundColor: "{colors.short}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 12px 20px
    height: 44px
  text-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 10px 14px
    height: 44px
  text-input-focused:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  top-nav:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    height: 64px
  app-sidebar:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
  nav-item-active:
    backgroundColor: "{colors.brand-wash}"
    textColor: "{colors.brand-pressed}"
    rounded: "{rounded.md}"
  feature-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 24px
  product-mockup-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  pricing-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 32px
  pricing-card-featured:
    backgroundColor: "{colors.harbour}"
    textColor: "{colors.on-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 32px
  rota-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: 16px
  rota-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
  pill-available:
    backgroundColor: "{colors.available-wash}"
    textColor: "{colors.available}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  pill-leave:
    backgroundColor: "{colors.leave-wash}"
    textColor: "{colors.leave}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  pill-sick:
    backgroundColor: "{colors.sick-wash}"
    textColor: "{colors.sick}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  pill-short:
    backgroundColor: "{colors.short-wash}"
    textColor: "{colors.short}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  pill-rest:
    backgroundColor: "{colors.rest-wash}"
    textColor: "{colors.rest}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  footer:
    backgroundColor: "{colors.harbour}"
    textColor: "{colors.harbour-muted}"
    typography: "{typography.caption}"
    padding: 64px 32px
---

# Coverboard DESIGN.md

A design system for Coverboard (coverboard.io): leave, absence and shift cover for UK care homes, home care providers and hospitality teams.

This file is an original Coverboard system. Its atmosphere draws on two public references from [getdesign.md](https://getdesign.md) / [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md): **Intercom** for the marketing site (soft cream canvas, one confident accent, product screenshots as the protagonist) and **Cal.com** for the app (clean neutral scheduling UI, generous but workmanlike whitespace, real product chrome shown at small scale). It does not copy Intercom's Fin Orange, Intercom cream `#F5F1EC`, Cal Sans, or Cal.com's black-CTA brand.

**Inter** is already loaded with `next/font/google` and is kept as the typeface across marketing and the app.

The brand colour is **Coverboard Teal** `{colors.brand}` `#0E7C74`. It was chosen to feel calm and caring in care settings, and to stand apart from the blue-heavy HR and rota market. White text on the teal fill meets WCAG AA (4.5:1). The CB logo mark, the site `themeColor`, and primary buttons should be recoloured from the old Tailwind blue (`#2563EB`) to this teal.

## Visual theme and atmosphere

Coverboard should feel like a calm, capable colleague on a busy morning: the phone has just rung, someone is off, and the manager needs to see the gap and who can step in. The work is serious (staffing, rest rules, statutory pay) but the people using it are not designers or engineers. Warmth comes from the linen marketing canvas and plain UK English. Authority comes from clear hierarchy, tabular figures, and status colour that can be read in a second.

Two surfaces, one brand:

- **Marketing** lives on `{colors.linen}` (`#F3F0E8`), a soft parchment ground, not pure white. White cards (`{colors.paper}`) lift off that linen with a thin flax hairline. Headlines sit in `{colors.ink}`. The only chromatic accent in the chrome is Coverboard Teal. Every major section should show a real product fragment (a cover list, a short-shift warning, a payroll figure), not an abstract illustration.
- **The app** lives on `{colors.paper}` white with `{colors.mist}` for quiet bands, table stripes and sidebar washes. Density is higher. Colour is mostly reserved for status: available, on leave, sick, short of cover, and the 11-hour rest warning. The app should feel like a scheduling tool, not a marketing page: no linen backgrounds behind a rota, no oversized display type, no decorative blur.

The logo is a rounded square in Coverboard Teal with white **CB** letters, plus the wordmark "Coverboard" in Inter at weight 600, set in ink (or white on harbour). Recolour the existing mark to `{colors.brand}`; do not leave it in the old Tailwind blue, and do not redraw it in orange or black.

Tagline, from the live site: "Know who's off. Know where you're short."

## Colour palette and roles

### Surfaces

| Token | Hex | Job |
|---|---|---|
| `{colors.linen}` | `#F3F0E8` | Marketing page canvas. Never used as the app background. |
| `{colors.paper}` | `#FFFFFF` | Cards on marketing, and the app canvas. |
| `{colors.mist}` | `#F7F6F2` | App soft bands, zebra rows, sidebar hover wash, empty calendar cells. |
| `{colors.sand}` | `#EBE7DF` | Quiet marketing bands, secondary tiles, disabled fills. |
| `{colors.harbour}` | `#1B2430` | Marketing footer and the featured pricing tier. The only large dark surface. |
| `{colors.on-dark}` | `#FFFFFF` | Text and icons on harbour or on brand teal. |
| `{colors.harbour-muted}` | `#9AA3B0` | Secondary footer text and footer links at rest. |

### Ink

| Token | Hex | Job |
|---|---|---|
| `{colors.ink}` | `#1C1C19` | Headlines, nav, primary body emphasis. A warm near-black, not pure black. |
| `{colors.slate}` | `#3F3F3A` | Body copy. |
| `{colors.stone}` | `#6A6A64` | Captions, helper text, timestamps, placeholders. |
| `{colors.pebble}` | `#9A978E` | Disabled labels, legal fine print, empty-state hints. |
| `{colors.flax}` | `#DDD8CE` | Marketing hairlines and card edges on linen. |
| `{colors.line}` | `#E6E4DC` | App hairlines, table rules, input borders. |

### Brand

| Token | Hex | Job |
|---|---|---|
| `{colors.brand}` | `#0E7C74` | Coverboard Teal. Logo, primary button fills, focus rings, and key wayfinding. White text on this fill is 5.06:1, which meets WCAG AA. |
| `{colors.brand-pressed}` | `#0B5F59` | Teal deep. Pressed or active brand controls, and teal text on the linen canvas (eyebrows, text links), where `#0E7C74` would fall just short of AA. |
| `{colors.brand-wash}` | `#EAF7F5` | Teal wash. Selected nav item, soft link chips, in-app focus wash. |
| `{colors.on-brand}` | `#FFFFFF` | Label on a brand button or the CB mark. |
| `{colors.focus-ring}` | `#0E7C74` | 2px focus ring, offset 2px, on interactive controls. |

Coverboard Teal is a signal colour, not a fill for large bands. Do not set a whole marketing section or an app page background to `#0E7C74`. A small wash (`{colors.brand-wash}`) is fine for selection. On `{colors.linen}`, use `{colors.brand-pressed}` for text and links so contrast stays at or above 4.5:1. On `{colors.paper}`, either brand or brand-pressed is fine for text.

### Status colours

These are the operational colours of the product. They must stay consistent in the app, in marketing mockups, and in email.

| Status | Token | Hex | Wash | Use |
|---|---|---|---|---|
| Available / covered | `{colors.available}` | `#1B7A33` | `{colors.available-wash}` `#E8F7EB` | Someone is free to cover; a shift is at or above its minimum. Pill label: "Free" or "Covered". Calendar dots for a healthy shift. |
| On leave | `{colors.leave}` | `#4A5D8F` | `{colors.leave-wash}` `#EBEEF6` | Booked holiday or other approved leave. A cool blue-grey, kept distinct from Coverboard Teal so leave chips are not mistaken for a brand control. |
| Sick | `{colors.sick}` | `#9B2C2C` | `{colors.sick-wash}` `#F8E8E8` | A person is off sick. Use for the person or the absence record, not for a short shift (that is "Short"). |
| Short / below minimum | `{colors.short}` | `#B42318` | `{colors.short-wash}` `#FDECEC` | A shift is below its minimum. The most urgent state on a rota. Also the destructive button and error text. |
| Rest-rule warning | `{colors.rest}` | `#8A5A10` | `{colors.rest-wash}` `#F8F0D8` | The person is not free because they would not get 11 hours' rest. Pill label: "Needs 11h rest". Never look like an error: it is a rule, not a fault. |
| May be short | `{colors.rest}` | `#8A5A10` | `{colors.paper}` with a 1px dashed `{colors.rest}` outline | A location that could be below its minimum, depending on people without a working pattern. Outlined because it isn't certain, so it doesn't read as the filled rest-rule pill. Pill label: "May be short". |
| Pending | `{colors.pending}` | `#8A5A10` | `{colors.pending-wash}` `#F8F0D8` | A cover offer or leave request waiting for a response. Same family as rest; distinguish with the label, not a second yellow. |

Available is a brighter leaf green (`#1B7A33` on `#E8F7EB`, 4.88:1) so it cannot be confused with Coverboard Teal. The older forest green `#176B43` sat too close in hue. On leave stays a blue-grey (`#4A5D8F`) and remains visually separate from the teal accent.

Do not use raw Tailwind greens, reds or ambers (`emerald-500`, `#EF4444`, `#F59E0B`) for new work. Map existing chips to the tokens above when those screens are next touched.

Leave-type colours already stored on records (annual leave `#3B82F6`, maternity purple, and so on) may remain on older calendar chips until they are migrated. New UI should prefer the status tokens in this file, and should not invent a sixth "rainbow" of type colours for everyday cover decisions.

## Typography

**Inter** carries the whole system: marketing display, body, UI, buttons and nav. It is a free Google font, already shipped by the product, and it is close in role to the Inter UI layer of the Cal.com reference. There is no second display family and no proprietary face to license.

Load Inter with the Latin subset and the weights **400, 500, 600, 700**. Enable `font-feature-settings: "rlig" 1, "calt" 1` as the product already does, and use `font-variant-numeric: tabular-nums` anywhere a manager compares numbers: times (`07:10`), shift hours (`08:00-20:00`), headcount (`4 / 5`), weekly hours (`22h`), money (`£19`, `£147.90`), and rest (`11h`).

| Style | Size | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `{typography.display-xl}` | 64px | 600 | 1.05 | -1.6px | Marketing hero only |
| `{typography.display-lg}` | 48px | 600 | 1.10 | -1.2px | Marketing section titles on wide screens |
| `{typography.display-md}` | 36px | 600 | 1.15 | -0.8px | Mobile heroes, secondary marketing titles |
| `{typography.headline}` | 28px | 600 | 1.25 | -0.4px | Page titles in the app, smaller marketing heads |
| `{typography.title}` | 20px | 600 | 1.35 | -0.2px | Card titles, feature headings |
| `{typography.title-sm}` | 16px | 600 | 1.40 | 0 | Row titles, modal headings, pricing plan names |
| `{typography.body-lg}` | 18px | 400 | 1.55 | 0 | Marketing lede, important supporting copy |
| `{typography.body}` | 16px | 400 | 1.55 | 0 | Default marketing and app body. Inputs on phones stay at 16px to avoid iOS zoom. |
| `{typography.body-sm}` | 14px | 400 | 1.50 | 0 | Compact app copy, table cells, helper sentences |
| `{typography.caption}` | 13px | 500 | 1.40 | 0 | Pills, timestamps, legal lines, table headers |
| `{typography.eyebrow}` | 13px | 600 | 1.30 | 0.04em | Section labels such as "Finding cover". Sentence case, not full capitals. |
| `{typography.button}` | 15px | 600 | 1.20 | 0 | Default buttons |
| `{typography.button-sm}` | 14px | 600 | 1.20 | 0 | Compact app buttons |
| `{typography.nav}` | 14px | 500 | 1.40 | 0 | Marketing links and app sidebar items |

Display type is weight 600 with negative tracking, not 700 and not 500. Body stays at 400. Do not set marketing headlines in a serif, and do not set long body copy at weight 600.

## Components

### Buttons

All buttons use `{rounded.md}` (8px). Do not pill-round them. Minimum height is 44px in marketing and on touch; the app may use 40px for compact toolbars if the hit area is still 44px.

**`button-primary`**: Coverboard Teal fill, white label. The default CTA on marketing and in the app ("Get started free", "Approve", "Log sickness"). Pressed state is `{colors.brand-pressed}`. Disabled: `{colors.sand}` fill, `{colors.pebble}` text, no brand teal.

**`button-secondary`**: `{colors.paper}` fill, `{colors.ink}` label, 1px `{colors.flax}` or `{colors.line}` border. Used for "See what's in each plan" and other supporting actions.

**`button-ghost`**: No fill at rest, `{colors.slate}` label. Hover or press may use `{colors.mist}`.

**`button-destructive`**: `{colors.short}` fill, white label. Only for irreversible or warning actions (reject, delete, override below minimum when that is the explicit act). Never for ordinary navigation.

A page should have one primary button in view. Do not place a teal CTA and a red CTA side by side unless the manager is choosing between approve and a destructive alternative.

### Cards

**`feature-card`**: White on linen, `{rounded.lg}` 12px, 24px padding, 1px `{colors.flax}` border. No drop shadow on marketing cards; the linen-to-paper lift is enough.

**`product-mockup-card`**: The protagonist of a marketing section. `{rounded.xl}` 16px, white, flax hairline, 24px padding (or flush if the mockup needs the full tile). Show real product UI: a cover list, a short-shift count, a payroll row.

**`pricing-card`**: Same as a feature card with 32px padding. Plan names in `{typography.title-sm}`, prices in `{typography.display-md}` with tabular figures, period in `{typography.body-sm}` stone ("/mo", "Excl. VAT where applicable"). Current plans: Free; Starter £19; Growth £49; Scale £99; Pro £179.

**`pricing-card-featured`**: Inverts to `{colors.harbour}` with `{colors.on-dark}` type. Use for the recommended mid-market plan (Growth, "For a care home or busy site") rather than inventing a coloured border.

**`rota-card`**: App and mockup container for a day's cover or a short-shift warning. `{rounded.lg}`, 16px padding, `{colors.line}` hairline. May carry a 3px left edge in the relevant status colour (short, available) when the state must be visible in a list.

### Inputs and forms

**`text-input`**: White fill, `{rounded.md}`, 1px `{colors.line}` border, 10px 14px padding, height 44px (16px type on viewports below 640px, as the product already enforces). Placeholder in `{colors.stone}`.

**`text-input-focused`**: Border and 2px ring in `{colors.brand}`. No glow.

Error text and the input border turn `{colors.short}`. Helper text sits below in `{typography.caption}` and `{colors.stone}`. Labels are `{typography.caption}` or `{typography.body-sm}` in ink, never all caps.

Selects, textareas and date fields share the same radius, height and border. Checkboxes and radios use Coverboard Teal when selected, 4px radius on checkboxes, full circle on radios.

### Navigation

**`top-nav`** (marketing): Sticky linen bar, 64px tall, logo left, links in `{typography.nav}` ink, primary CTA right. Below 768px, links collapse to a menu; the primary CTA stays visible.

**`app-sidebar`**: White (or mist) column, logo and workspace name at the top, items at 14px/500, 8px item radius. **`nav-item-active`** uses `{colors.brand-wash}` and `{colors.brand-pressed}` text, not a solid teal block.

App top bar is white with a bottom `{colors.line}` rule, 16px page title, and utility actions on the right. Do not reuse the linen canvas in the authenticated chrome.

### Rota and calendar cells

**`rota-cell`**: Compact, `{rounded.sm}` 6px, `{typography.caption}`, tabular figures. A day cell can show a status dot (8px) or a thin bottom bar: available green when cover is at minimum, short red when it is not. Leave and sickness render as short chips inside the cell, using the leave and sick pills, and must remain legible at 8-10px on a month grid (the current calendar already tightens type on small screens).

Empty or future cells use `{colors.mist}`. Today's cell may use a 1px `{colors.brand}` outline, not a teal fill.

### Status pills

Pills are the quick language of the product. `{rounded.pill}`, `{typography.caption}`, padding 2px 8px (app) or 4px 10px (marketing mockups). Background is the wash, text is the solid status colour. Labels stay short and plain:

- "Free"
- "Covered"
- "On leave"
- "Sick"
- "1 person needed" / "Below minimum"
- "Needs 11h rest"
- "Waiting"

Do not use colour alone. Every pill has a text label. Do not outline pills in brand teal.

### Tables

Used for team lists, payroll reports and audit logs. Header row in `{typography.caption}`, `{colors.stone}`, optional `{colors.mist}` fill. Row borders are `{colors.line}`. Figures (pay, hours, balances) are right-aligned with tabular numbers. Hover or selected row may use `{colors.brand-wash}` at low emphasis, or `{colors.mist}` if the row is not a brand action. Compact row height around 44-48px so a row is tappable on a phone.

## Layout and spacing

Base unit is 4px. Common steps: 4, 8, 12, 16, 24, 32, 48. Marketing sections use `{spacing.section}` 96px vertical padding (64px on small screens). Feature cards pad 24px; pricing cards 32px; app rota cards 16px.

Marketing content width is about 1120-1200px, centred, with 24px side gutters (16px on small screens). Feature grids are 3-up, then 2-up below 1024px, then 1-up below 768px. Pricing may go 5-up only on very wide screens; from desktop down it should wrap to 3 then 2 then 1, so plan names and prices never squash.

The app uses a persistent sidebar (about 240px) plus a fluid main column, collapsing to a slide-over menu below 768px. Page headers are 24-32px below the top bar. Do not centre app working views like a landing page.

Whitespace should feel tidy, not luxurious. A manager scanning a rota would rather see more of the week than a large empty hero.

## Depth and elevation

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow, no border | Marketing hero type, app page background |
| Hairline | 1px flax (marketing) or line (app) | Cards, inputs, tables, sidebar edges |
| Lift | Paper on linen, hairline only, no shadow | Marketing feature and product cards |
| Quiet shadow | `0 1px 2px rgba(28,28,25,0.06)` | App popovers, dropdowns, sticky toolbars |
| Raised | `0 8px 24px rgba(28,28,25,0.10)` | Modals and the mobile nav drawer |
| Inverse | Harbour fill, no shadow | Footer, featured price card |

Marketing cards do not use drop shadows; the linen ground does that work. The app may use the quiet shadow for floating chrome, never for every table row. No glassmorphism, no neon glow, no heavy brand-coloured shadows.

## Marketing vs app surfaces

Treat these as two expressions of one system, not two products.

**Marketing (Intercom-like)**

- Canvas is linen. Cards are paper. Footer is harbour.
- Headlines may use display sizes. Eyebrows may appear above a section, in sentence case, in `{colors.brand-pressed}` (on linen) or `{colors.stone}`.
- Primary CTA is Coverboard Teal, not charcoal and not orange.
- Show the product: a sick call logged, a short shift, a list of who could cover (Free vs Needs 11h rest), a payroll row with SMP or SSP. Copy stays short and concrete.
- Trust lines under the hero stay quiet (`UK GDPR compliant`, `UK data residency`, `No card required`, `Cancel anytime`).
- Do not put linen behind in-product screenshots in a way that recedes the UI; the mockup itself should look like the app (white, mist, status pills).

**App (Cal.com-like)**

- Canvas is paper. Soft bands are mist. Hairlines are line.
- Type starts at headline 28px and mostly lives at 14-16px.
- Status colour does the talking. Brand teal is for the thing the manager can do next, not for decoration.
- Controls are 8px radius, 40-44px tall, Inter 600 labels.
- Empty states are plain sentences, with one primary action, never an illustration-heavy blank.

## Voice and content

UK English throughout. Be plain, warm and specific. The reader is a care home or hospitality manager, often on a phone at the start of a shift, not a software buyer on a laptop.

Write like the live site already does:

- "Know who's off. Know where you're short."
- "When someone calls in sick, log it and see exactly which shift is short and who's free to cover."
- "Would you like me to send over a bit more information on how it works?" (outreach only)

Do:

- Use "holiday", "sickness", "rota", "cover", "staff", "shift", "11 hours' rest".
- Name the consequence: "Approving leaves 2 of 3 on shift", "Needs 11h rest", "Nights drop to 3 of 4 on 2 days".
- Prefer short sentences and ordinary words. "See who's free to cover" beats "optimise workforce allocation".
- Use UK spelling: organised, colour, favour, travelling, cancelled, litre is rare here but programme not program when it is not software.
- Prices in pounds, VAT called out as exclusive where applicable. Plans: Free, Starter £19, Growth £49, Scale £99, Pro £179, month-to-month, no contract, no card to start.

Do not:

- Offer a walkthrough, a call or a demo in marketing or outreach. The product asks if someone would like a bit more information.
- Use Americanisms (vacation, paycheck, organize) or intern-speak (synergy, unlock, supercharge, "seamless", "delight").
- Use em-dashes. Use a full stop, a comma, a colon, or a hyphen.
- Joke about being short-staffed. The situation is stressful enough.
- Invent legal advice. Statutory pay, right to work and rest rules are described as what the product works out or flags, not as counsel.

## Do's and don'ts

### Do

- Keep Coverboard Teal `#0E7C74` as the only brand accent.
- Use linen for marketing canvases and white for the app.
- Lead marketing sections with a real product fragment and a status pill.
- Set Inter at 600 with negative tracking for display, 400 for body.
- Use tabular numbers for time, hours, headcount and money.
- Label every status with words, not colour alone.
- Keep buttons at 8px radius and at least 44px tall on touch.
- Write in UK English, plainly, for a tired manager on a phone.

### Don't

- Don't switch the accent to Intercom orange, Cal.com black, or the old Tailwind blue (`#2563EB`).
- Don't put the app on a cream background, and don't put marketing on a cold grey one.
- Don't use drop shadows on marketing cards, or neon glows anywhere.
- Don't introduce a second display font.
- Don't pill-round primary buttons, and don't use all-caps tracked eyebrows.
- Don't flood a view with brand teal fills.
- Don't use red for the 11-hour rest warning; that is ochre, and the label is "Needs 11h rest".
- Don't write American English, or marketing clichés, or em-dashes.

## Responsive behaviour

Managers often open Coverboard on a phone, sometimes one-handed, at the start of a shift. Design for that first in the app, and make sure marketing never hides the primary action.

| Name | Width | Key changes |
|---|---|---|
| Desktop | 1280px and up | Default marketing grid (3-up features). App sidebar visible. |
| Laptop | 1024px | Feature grid may go 2-up. Pricing wraps. |
| Tablet | 768px | Marketing nav collapses. App sidebar becomes a drawer. Single or two-column cards. |
| Phone | 480px and below | One column. Display-xl scales toward display-md (about 32-36px). Hero CTA is full width. Rota cards stack. Calendar chips use the smaller type already used in the product. |

Touch targets are at least 44px on the phone. Form controls stay at 16px type below 640px so iOS does not zoom (already enforced in `globals.css`). Sticky approve / log-sickness actions should remain reachable with the thumb, above the browser chrome.

Month calendars may compact labels rather than require horizontal scrolling. If a table cannot shrink, scroll horizontally inside the table, not the whole page, and keep the name column pinned where possible.

The interface honours reduced-motion: the existing `rise` entrance should not be required to understand a section.

## Agent prompt guide

When implementing or proposing UI for Coverboard, follow this file rather than inventing a new look.

1. Decide the surface first: marketing (linen, paper cards, harbour footer) or app (paper, mist, line hairlines).
2. Use tokens by name (`{colors.brand}`, `{colors.available}`, `{typography.body}`) rather than raw Tailwind palette colours. Replace the old `brand-600` blue (`#2563EB`) with Coverboard Teal when those classes are next touched.
3. Primary actions use `{component.button-primary}`. One primary button per view.
4. Any cover, leave or absence state must use the status tokens and a short UK English label. Rest-rule blocks use `{component.pill-rest}`, never a red error pill.
5. Headlines on marketing use Inter 600 and the display scale. App pages use `{typography.headline}` or `{typography.title}`. Body is Inter 400.
6. Times, money and counts use tabular figures.
7. Do not add illustrations, stock photos of smiling carers, or decorative gradients. If you need a picture, show the product.
8. Copy is UK English, short, and concrete. No em-dashes. No demo or walkthrough offers.
9. Check the phone layout: 44px targets, 16px inputs, a visible primary action, and status pills that still read when wrapped.
10. After editing this file, keep YAML tokens, component names and hex values in agreement with the prose tables.

## Notes and known gaps

- This system records the brand as it should be used going forward. The live logo, `themeColor` and some buttons still use the old Tailwind blue `#2563EB`; recolour them to Coverboard Teal. Parts of the app also still use default Tailwind greens, emerald, amber and red. Prefer the tokens here for new work, and migrate old chips when those screens are next edited.
- Dark mode is not offered. Harbour is an inverse band, not a theme.
- Motion is short and never needed to understand a screen. Marketing: the hero headline blurs into focus, and feature cards and steps fade up once as they scroll into view (`rise`, 0.5s, for other fragments). App: dashboard counts count up, "Could cover" rows arrive one after another, onboarding steps fill and tick, toasts slide in and can be swiped away, buttons give slightly when pressed, and approving below minimum is a press-and-hold. All of it honours reduced motion. The app should not animate colour changes in a way that hides a short shift.
- Iconography follows the existing Lucide set, 20-24px in nav, 16px inline, 1.75-2px stroke, currentColor.
- Statutory pay, the parental tracker, right to work, the audit log and plan names should be worded as they are on coverboard.io; this file does not change the product offer.

# Coverboard design system: Clay

Coverboard follows the **Clay** design from getdesign.md
(https://getdesign.md/clay/design-md). It has a warm cream canvas, near-black
ink, deep-teal primary actions, generous rounded corners, and saturated
single-colour cards that carry small pieces of product UI.

The tokens live in `tailwind.config.ts` and `src/app/globals.css`. Use them
through Tailwind classes. Don't hard-code hex values.

## How Clay maps onto Coverboard's classes

The existing scales were remapped, so existing class names already render in
Clay:

| Class family | Now means |
|---|---|
| `brand-*` | Mint (`50`–`300`) through Clay deep teal (`600` `#1a3a3a`) to near-black (`800`+). `bg-brand-600` is the primary button. `text-brand-600` is a link. |
| `gray-*` | Warm neutrals: `50` surface-soft `#faf5e8`, `100` surface-card `#f5f0e0`, `200` hairline `#ebe6d6`, `500` muted `#6a665e`, `700` body `#3a3a3a`, `950` ink `#0a0a0a`. Clay never uses cool greys. |
| `clay-*` | Clay's own tokens: `canvas`, `surface-soft`, `surface-card`, `surface-strong`, `ink`, and the card colours `pink`, `teal`, `lavender`, `peach`, `ochre`, `mint`, `coral`. |
| `rounded-md` / `-lg` / `-xl` | 12px (buttons, inputs) / 16px (content cards) / 24px (feature cards, dialogs). `rounded` is 8px and `rounded-sm` is 6px. |
| `tracking-display` | -0.035em, for display headlines. |

The page background (`body`) is the cream canvas `#fffaf0`. White (`bg-white`)
cards and inputs sit on it as a slight lift.

## Type

- Inter throughout. Plain Black is Clay's licensed display face, and Inter at
  weight 500 is the documented substitute.
- Display headlines (h1, section h2) use `font-medium tracking-display` and a
  tight leading (`leading-[1.02]` to `leading-[1.05]`). Don't go bolder than
  500 on display type.
- Titles use `font-semibold`. Body text uses the regular weight. Buttons use
  `font-semibold` at 14px.

## Components

- **Primary button:** `bg-brand-600 text-white`, 44px tall (`h-11`),
  `rounded-md`, semibold. The shared `Button` component already does this.
- **Button on a coloured card:** `bg-clay-canvas text-gray-950`.
- **Inputs and selects:** 44px tall (`h-11`), `rounded-md`, 1px
  `border-gray-300`.
- **Cards:** `rounded-lg`, 1px `border-gray-200`, no shadow. Depth comes from
  colour, not shadows.
- **Feature cards:** `rounded-xl`, `p-6 md:p-8`, filled with one Clay colour.
  Use ink text on lavender, peach, ochre and mint. Use white text on teal.
  Don't use pink behind small white text, because the contrast is too low for
  body copy.
- **Badges:** pill-shaped (`rounded-full`). The default badge is cream
  (`bg-gray-100 text-gray-950`).
- **Footer:** cream (`bg-clay-surface-soft`). Clay doesn't use dark footers.

## Do

- Keep every page on the cream canvas.
- Cycle card colours, and don't put the same colour twice in a row. The order
  is lavender → peach → teal → ochre → mint.
- Put real product UI fragments inside coloured cards.

## Don't

- Don't use cool greys (`slate`, `zinc`), blue accents or heavy shadows.
- Don't use a dark footer or dark full-bleed bands. A coloured CTA is an inset
  `rounded-xl` card.
- Don't add a seventh card colour.

## Not covered yet

- Transactional emails (`src/lib/email*`), OG images, the PWA icons and
  `public/logo.svg` still use the old blue `#2563eb`.
- Clay's claymation illustrations are commissioned art. Coverboard has none.

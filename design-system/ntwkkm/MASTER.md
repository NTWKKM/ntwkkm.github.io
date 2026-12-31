# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** NTWKKM
**Updated:** 2026-12-31 (Tactile Clinical Almanac & Workbench Redesign — ADR-036)
**Category:** Medical Research Almanac & Clinical Workbench
**Token files:** `tokens.json` (W3C Design Tokens Community Group JSON).
**CSS variables:** `tokens.css` (`:root` custom properties).
Token files are master-level only; `--page` overrides do not emit tokens.
**Design Dials:** Variance 5/10 (Balanced / Modern) | Motion 4/10 (Standard) | Density 5/10 (Standard)

---

## Global Rules

### Color Palette

| Role | OKLCH (`shared.css`) | Fallback Hex | CSS Variable |
|------|----------------------|--------------|--------------|
| Paper (Slate Stock) | `oklch(91.5% 0.011 248)` | `#DEE4EC` | `--color-paper` |
| Paper 2 (Workbench Band) | `oklch(88% 0.013 248)` | `#D4DBE5` | `--color-paper-2` |
| Sheet (Printed Page) | `oklch(98.8% 0.004 248)` | `#FBFCFD` | `--color-sheet` |
| Ink (Primary Text) | `oklch(17% 0.024 250)` | `#0D1219` | `--color-ink` |
| Ink 2 (Secondary) | `oklch(29% 0.022 250)` | `#242E3A` | `--color-ink-2` |
| Muted (Meta Text) | `oklch(42% 0.018 248)` | `#454F5C` | `--color-muted` |
| Rule (Hairline) | `oklch(78.5% 0.014 248)` | `#B5BFC9` | `--color-rule` |
| Rule 2 (Firm Bar) | `oklch(26% 0.022 250)` | `#1D2630` | `--color-rule-2` |
| Accent (Clinical Cobalt-Slate) | `oklch(42% 0.155 255)` | `#1B4EA6` | `--color-accent` |
| On Accent | `oklch(99% 0.003 250)` | `#FBFCFE` | `--color-accent-ink` |
| Accent Soft | `oklch(42% 0.155 255 / 0.09)` | — | `--color-accent-soft` |
| Field (Dark Colophon Ink) | `oklch(17% 0.024 250)` | `#0D1219` | `--color-field` |
| Field Ink | `oklch(96% 0.006 248)` | `#F1F3F6` | `--color-field-ink` |
| Mark (Signal Vermilion) | `oklch(54.5% 0.215 29)` | `#D42318` | `--color-mark` |
| Mark Text (Small Text) | `oklch(45.5% 0.195 29)` | `#B11F13` | `--color-mark-text` |
| Health (Status) | `oklch(49% 0.14 152)` | `#15803D` | `--color-health` |
| Focus Ring | `oklch(45.5% 0.195 29)` | `#B11F13` | `--color-focus` |

**Color Notes:** Authoritative values live in `shared.css` (`:root` and `[data-theme="dark"]`). Root page stylesheets (`index.css`, `blog.css`) must reference tokens only (`lint-css.js` enforces zero literal colours outside `shared.css`).

### Typography

- **Display / Structural Font:** `var(--font-display)` — `"Radio Canada Big", "Sarabun", ui-sans-serif, system-ui, sans-serif`
- **Editorial Serif Font:** `var(--font-serif)` — `"Newsreader", "Sarabun", Georgia, ui-serif, serif`
- **Body / UI Font:** `var(--font-body)` — `"Radio Canada", "Sarabun", ui-sans-serif, system-ui, sans-serif`
- **Thai Prose Font:** `var(--font-thai)` — `"Sarabun", "Radio Canada", system-ui, sans-serif`
- **Mood:** medical, clean, accessible, editorial, trustworthy
- **Loading Policy:** Self-hosted `woff2` files in `assets/fonts/`, declared via `@font-face` at the top of `shared.css` with `font-display: swap`. Never link to Google Fonts or any external font service.

### Spacing Variables

*Density: 5/10 — Standard*

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Elevation & Rules

| Token | Value | Usage |
|-------|-------|-------|
| `--rule-hair` | `1px` | Hairline row and sheet divisions |
| `--rule-bar` | `2px` | Firm header bars, active needles, Key Clinical Points top rule |
| `--shadow-sm` / `--shadow-hover` | `none` | Flat Almanac surfaces (no drop shadows on cards) |
| `--shadow-lg` | `0 12px 32px oklch(16% 0.03 225 / 0.12)` | Native `<dialog>` modals only |

---

## Component Specs

### Buttons

```css
/* Primary Button (Signal Vermilion) */
.btn-primary {
  background: var(--color-mark);
  color: var(--color-mark-ink);
  border: 1px solid var(--color-mark);
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius);
  font-weight: 600;
  transition: background-color var(--dur-short) var(--ease-out),
    border-color var(--dur-short) var(--ease-out);
  cursor: pointer;
}

.btn-primary:hover {
  background: var(--color-mark-hover);
  border-color: var(--color-mark-hover);
}

/* Secondary Button */
.btn-secondary {
  background: var(--color-sheet);
  color: var(--color-ink);
  border: 1px solid var(--color-rule-2);
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius);
  font-weight: 500;
  transition: background-color var(--dur-short) var(--ease-out),
    border-color var(--dur-short) var(--ease-out),
    color var(--dur-short) var(--ease-out);
  cursor: pointer;
}
```

### Cards (Printed Sheets)

```css
.card {
  background: var(--color-sheet);
  border: var(--rule-hair) solid var(--color-rule);
  border-top: var(--rule-bar) solid var(--color-ink);
  border-radius: var(--radius-sm);
  padding: var(--space-lg);
  transition: border-color var(--dur-short) var(--ease-out);
}

.card:hover {
  border-top-color: var(--color-mark);
}
```

### Inputs

```css
.input {
  padding: var(--space-sm) var(--space-md);
  background: var(--color-card);
  color: var(--color-ink);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius);
  font-size: var(--text-base);
  transition: border-color var(--dur-micro) var(--ease-out);
}

.input:focus-visible {
  border-color: var(--color-accent);
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
```

### Modals

```css
dialog::backdrop {
  background: var(--color-overlay);
}

dialog.modal {
  background: var(--color-card);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-lg);
  max-width: 640px;
  width: min(640px, calc(100% - var(--space-lg)));
}
```

---

## Style Guidelines

**Style:** Accessible & Ethical

**Keywords:** Accessible, inclusive interface, high contrast, large text (16px+), keyboard navigation, screen reader friendly, accessibility standards aware, focus state, semantic

**Best For:** Government, healthcare, education, inclusive products, large audience, legal compliance, public

**Key Effects:** Clear focus rings (3-4px), ARIA labels, skip links, responsive design, reduced motion, 44x44px touch targets

### Page Pattern

**Pattern Name:** Trust & Authority + Conversion

- **Conversion Strategy:** Security badges. Case studies. Transparent pricing. Low-friction form. Provide pause/stop and stop the logo carousel on focus, hover, and reduced motion. Previous/next controls provide the keyboard equivalent; pause offscreen/hidden and render a static logo set under reduced motion.
- **CTA Placement:** Contact Sales / Get Quote (primary) + Nav
- **Section Order:** Hero (mission/credibility) > Proof (logos, certs, stats) > Solution overview > Clear CTA path

---

## Motion

CSS-only tactile instrument transitions (`--ease-out: cubic-bezier(0.2, 0.9, 0.2, 1)`), animating only `transform`, `opacity`, and colours (never `transition: all` or layout properties). All motion settles immediately under `prefers-reduced-motion: reduce`. No external GSAP dependency is bundled.

---

## Anti-Patterns (Do NOT Use)

- ❌ Outdated interface
- ❌ Confusing booking
- ❌ AI purple/pink gradients

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

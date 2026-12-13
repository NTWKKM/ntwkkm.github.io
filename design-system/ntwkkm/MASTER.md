# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** NTWKKM
**Generated:** 2026-12-13 10:33:03
**Category:** Medical Clinic
**Token files:** `tokens.json` (W3C Design Tokens Community Group JSON).
**CSS variables:** `tokens.css` (`:root` custom properties).
Token files are master-level only; `--page` overrides do not emit tokens.
**Design Dials:** Variance 5/10 (Balanced / Modern) | Motion 4/10 (Standard) | Density 5/10 (Standard)

---

## Global Rules

### Color Palette

| Role | OKLCH (`shared.css`) | Fallback Hex | CSS Variable |
|------|----------------------|--------------|--------------|
| Paper (Canvas) | `oklch(98.6% 0.004 252)` | `#F8FAFC` | `--color-paper` |
| Paper 2 (Mist) | `oklch(95.8% 0.008 252)` | `#EFF3F8` | `--color-paper-2` |
| Card Surface | `oklch(100% 0 0)` | `#FFFFFF` | `--color-card` |
| Ink (Primary Text) | `oklch(20.5% 0.028 255)` | `#0F172A` | `--color-ink` |
| Ink 2 (Secondary) | `oklch(35% 0.024 252)` | `#334155` | `--color-ink-2` |
| Muted (Meta Text) | `oklch(48% 0.02 250)` | `#475569` | `--color-muted` |
| Rule (Border) | `oklch(89% 0.012 252)` | `#D8E0EC` | `--color-rule` |
| Accent (Clinical Aegean Teal) | `oklch(49% 0.082 208)` | `#0A6D79` | `--color-accent` |
| On Accent | `oklch(99% 0.003 205)` | `#FAFCFD` | `--color-accent-ink` |
| Accent Soft | `oklch(95% 0.024 205)` | `#DDF4F6` | `--color-accent-soft` |
| Field (Rich Aegean Teal Band) | `oklch(44% 0.072 208)` | `#085E68` | `--color-field` |
| Field Ink | `oklch(98.5% 0.004 205)` | `#F7FBFB` | `--color-field-ink` |
| Mark (Signal Vermilion) | `oklch(57% 0.215 29)` | `#D9241B` | `--color-mark` |
| Mark Text (Small Text) | `oklch(51% 0.2 29)` | `#C83B1E` | `--color-mark-text` |
| Health (Status) | `oklch(55% 0.145 152)` | `#16A34A` | `--color-health` |
| Focus Ring | `oklch(52% 0.086 208)` | `#0C7683` | `--color-focus` |

**Color Notes:** Authoritative values live in `shared.css` (`:root` and `[data-theme="dark"]`). Root page stylesheets (`index.css`, `blog.css`) must reference tokens only (`lint-css.js` enforces zero literal colours outside `shared.css`).

### Typography

- **Display / Heading Font:** `var(--font-display)` — `"Radio Canada Big", "Sarabun", ui-sans-serif, system-ui, sans-serif`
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

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Component Specs

### Buttons

```css
/* Primary Button */
.btn-primary {
  background: var(--color-accent);
  color: var(--color-accent-ink);
  border: 1px solid var(--color-accent);
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius);
  font-weight: 600;
  transition: background-color var(--dur-short) var(--ease-out),
    border-color var(--dur-short) var(--ease-out),
    transform var(--dur-micro) var(--ease-out);
  cursor: pointer;
}

.btn-primary:hover {
  background: var(--color-accent-hover);
  border-color: var(--color-accent-hover);
  transform: translateY(-1px);
}

/* Secondary Button */
.btn-secondary {
  background: var(--color-card);
  color: var(--color-ink);
  border: 1px solid var(--color-rule);
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius);
  font-weight: 500;
  transition: background-color var(--dur-short) var(--ease-out),
    border-color var(--dur-short) var(--ease-out),
    color var(--dur-short) var(--ease-out);
  cursor: pointer;
}
```

### Cards

```css
.card {
  background: var(--color-card);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
  transition: border-color var(--dur-short) var(--ease-out),
    box-shadow var(--dur-short) var(--ease-out),
    transform var(--dur-short) var(--ease-out);
  cursor: pointer;
}

.card:hover {
  border-color: var(--color-accent);
  box-shadow: var(--shadow-hover);
  transform: translateY(-2px);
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

**Stagger List** (Standard) — Trigger: load or scroll | Duration: 300-450ms | Easing: `back.out(1.4)`

```js
gsap.from('.grid-item', { opacity: 0, scale: 0.92, y: 16, duration: 0.4, stagger: { each: 0.06, from: 'start', grid: 'auto' }, ease: 'back.out(1.4)' });
```

**Framework notes:** grid: 'auto' lets GSAP infer rows/columns from a CSS grid layout for a natural wave stagger; Use matchMedia('(prefers-reduced-motion: reduce)') to skip non-essential motion and render the final state immediately

- ✅ Combine with from: 'center' for a bento-grid layout to draw the eye inward first
- ❌ Don't use back.out on dense data tables; the overshoot reads as sloppy on informational UI
- ⚡ Group DOM writes; avoid interleaving layout reads (getBoundingClientRect) between staggered tweens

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

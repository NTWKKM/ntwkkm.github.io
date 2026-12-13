# NTWKKM Design System & Guidelines (DESIGN.md)

Last updated: *2026-12-13* (Clinical Editorial Aegean Teal & Slate + Signal Vermilion Redesign via UI/UX Pro Max — Master spec in `design-system/ntwkkm/MASTER.md`)

This document is the **core design guideline** for any AI agent or developer changing or creating interfaces in this repository (`index`, `blog`). Every UI change MUST follow it. The separately maintained `/pl/` sub-app follows its own guidelines in the private `NTWKKM/pl` repository.

---

## 1. Core Philosophy

- **Clinical Editorial (Aegean Teal & Slate + Signal Vermilion)**: crisp alabaster-slate paper (`--color-paper`), pure white elevated cards (`--color-card`), deep slate ink (`--color-ink`), rich clinical Aegean teal accent (`--color-accent`), luminous Aegean teal showcase band (`--color-field`, complementary to vermilion in both light and dark modes), and signal vermilion/orange (`--color-mark`) for brand marks and primary CTAs. Master design system and tokens are persisted in `design-system/ntwkkm/MASTER.md` (`tokens.json`, `tokens.css`).
- **Balanced 12-column structure & tactile surfaces**: repeating content (papers, tool groups, reader sheets) uses clean 1px `--color-rule` borders, soft clinical radii (`--radius-sm: 6px`, `--radius: 10px`, `--radius-lg: 14px`, `--radius-pill: 999px`), and subtle elevation shadows (`--shadow-sm`, `--shadow-hover`). Sticky frosted glass navigation bars (`--color-glass`, `backdrop-filter: blur(12px)`) keep primary navigation and `⌘K` search within reach.
- **Proportion & zero-overlap discipline**: filter strips (`.papers-toolbar`, `.works-tabs`) span full grid width (`grid-column: 1 / -1`) with `white-space: nowrap` pill tabs so labels never stack into narrow columns; desktop `.section-rail` labels float out of flow (`position: absolute`) and only render at `>= 94rem` so rail markers align cleanly and never collide with content.
- **Accessible motion**: GPU-only transitions (`transform`, `opacity`, colour, shadow — never `transition: all` or layout properties); content is visible with scripting off; under `prefers-reduced-motion: reduce` every motion settles immediately.
- **First-class dark mode**: re-derived slate-obsidian & luminous clinical teal (`[data-theme="dark"]` in `shared.css`), never inverted.

---

## 2. Typography

- **Display** (`var(--font-display)`): Radio Canada Big, weight 700, sentence case, tracking `-0.035em` (`-0.045em` at poster size), line-height 0.92 at poster size, 1.05 at section size. Item titles (paper and tool titles) use the display cut at 500.
- **Body and labels** (`var(--font-body)`): Radio Canada 400 for prose, 500 for labels, captions, nav links and meta, a step smaller, sentence case, untracked. No capitals in a label.
- **Thai** (`var(--font-thai)`, also `.thai-text` / `lang="th"`): Sarabun 400 and 600 with line-height 1.75.
- **Dates and counts**: the body face with `font-variant-numeric: tabular-nums` (`.mono` and `<time>` map here). `var(--font-mono)` is the system monospace stack, used only for the citation text box and the search key hint.

Fonts are self-hosted woff2 files in `assets/fonts/`, declared by `@font-face` at the top of `shared.css` with `font-display: swap`. Do not add a `<link>` to an external font service. A new weight or script means a new file there, a matching `@font-face`, and its name in the `FONTS` list of `sw.js` (bump `FONTS_CACHE`).

Scale tokens (homepage): `--type-poster` (hero head, about 106px at 1440), `--type-display` (the hero figure), `--type-section` (h2, about 52px at 1440), `--type-title`, `--type-lead`, `--type-body`, `--type-small`. The reader keeps the legacy `--text-xs` to `--text-xl` names. Running text is never below 13px.

---

## 3. Color Palette & CSS Variables

All colours MUST be tokens declared in `shared.css` (`:root` and `[data-theme="dark"]`), in OKLCH. **No literal colour or `font-family` outside the token block**; `lint-css.js` enforces it.

### 3.1. Light

| Token | Value | Role |
| --- | --- | --- |
| `--color-paper` | `oklch(98.6% 0.004 252)` | clinical alabaster-slate canvas (`#F8FAFC`) |
| `--color-paper-2` / `-3` | `oklch(95.8% …)` / `oklch(92.4% …)` | sidebar, wells, active subtle fills |
| `--color-card` | `oklch(100% 0 0)` | elevated white cards & reader sheet |
| `--color-ink` | `oklch(20.5% 0.028 255)` | deep clinical navy-slate headings & body |
| `--color-ink-2` | `oklch(35% 0.024 252)` | secondary clinical slate copy |
| `--color-muted` | `oklch(48% 0.02 250)` | meta, captions (`> 6:1` contrast) |
| `--color-rule` | `oklch(89% 0.012 252)` | crisp slate-navy card & row hairlines |
| `--color-edge` | `oklch(68% 0.02 252)` | interactive control borders |
| `--color-accent` | `oklch(49% 0.082 208)` | rich clinical Aegean teal accent & filter states |
| `--color-accent-soft` | `oklch(95% 0.024 205)` | soft mist-teal hover & pill tints |
| `--color-field` / `-card` | `oklch(44% 0.072 208)` / `oklch(49% 0.082 208)` | rich Aegean teal showcase band & luminous tool panels |
| `--color-field-ink` | `oklch(98.5% 0.004 205)` | crisp white ink on Aegean teal band (`> 7:1` contrast) |
| `--color-mark` / `-text` | `oklch(57% 0.215 29)` / `oklch(51% 0.2 29)` | signal vermilion/orange brand mark, primary CTA, active pager & reading progress |
| `--color-focus` | `oklch(52% 0.086 208)` | 2px keyboard focus ring |
| `--color-grid-line` / `-fill` | `oklch(57% 0.215 29 / 0.22)` / `0.045` | 12-column architectural grid blueprint (`G`) |

### 3.2. Dark

Re-derived in `[data-theme="dark"]` from the same hues; see `shared.css` for values. Elevation is lighter paper, never a shadow.

### 3.3. Legacy aliases

`--bg-body`, `--bg-card`, `--text-main`, `--text-muted`, `--border`, `--primary`, `--accent-vermilion*`, `--accent-teal*` and the rest remain in `shared.css` as aliases of the Grid tokens so `blog.css` keeps its roles: vermilion maps to the mark, teal to the ultramarine. New work uses the `--color-*` names.

---

## 4. UI Components & Patterns

### 4.1. Cards, rows and surfaces

- **Radii & Elevation**: soft clinical radii (`--radius-sm: 6px`, `--radius: 10px`, `--radius-lg: 14px`, `--radius-pill: 999px`) with 1px `--color-rule` borders and subtle `--shadow-sm` / `--shadow-hover` elevation on cards (`.paper-card`, `.article-view`, `.papers-toolbar`, `.project-group`).
- **Hover**: cards gently lift (`translateY(-2px)`) and shift border to `--color-accent`; links turn `--color-mark-text` with a crisp underline; external arrows nudge 2px up and right.
- **Spacing**: `--space-*` (2 to 144px) on the homepage, the legacy `--s-*` 4px scale in the reader.

### 4.2. Navigation & Masthead

- **Homepage nav**: sticky frosted clinical header (`72px`, `--color-glass`, `backdrop-filter: blur(12px)`, 1px `--color-rule` bottom border): left wordmark with rounded signal vermilion/orange mark (`.wordmark--line`), right controls (`Search ⌘K` pill trigger, `Research Blog`, `#theme-toggle`, GitHub).
- **Sections & scroll margin**: `#papers-section` and `#works-section` set `scroll-margin-top: 72px` so anchor navigation clears the sticky header cleanly.
- **Papers**: six to a page in a 3-column grid of elevated white editorial cards (`.paper-card`, 2 columns from `40rem`, 1 column on phones) below a full-width `.papers-toolbar` strip.
- **Tools**: `#works-section` uses the rich Aegean teal showcase band (`--color-field`). `.works-tabs` spans `grid-column: 1 / -1` directly under `.section-heading` with `white-space: nowrap` pill tabs so filters always stay on a crisp horizontal row; each `.project-group` sits in an elevated `--color-field-card` panel.
- **Reader** (`blog.html`): frosted `.reader-toolbar`, soft mist sidebar (`--color-paper-2`), and elevated white `.article-view` reading sheet (`--color-card`) with `68ch` focus mode.
- **Favicons / PWA icons**: signal vermilion SVG favicon (`#D9241B`, matching `oklch(57% 0.215 29)` rounded square, `#F8FAFC` letter); `manifest.json` background and theme colours match `--color-paper` (`#F8FAFC`).

### 4.3. Badges and Chips

- Specialty chips (`.tag-badge`) take `--color-accent` text; status labels on the deep teal band (`.project-status`) are rounded pills with `--color-field-rule` borders; filter chips (`.papers-chip`, `.works-tab`, `.sidebar-quick-btn`) switch to `--color-accent` fill with `--color-accent-ink` text when active (`aria-pressed="true"` / `aria-selected="true"`).
- Filter `<button>`s carry `aria-pressed` (or `role="tab"` + `aria-selected` for `.works-tab`).

### 4.4. AI Provenance Note

- Any block of AI-written text (reader summary, homepage paper comments) carries one `.ai-note` line: `--text-sm`, `--color-muted`, sentence case, no icon, no tint. It says what the AI did and tells the reader to check the original paper.
- A date beside AI-summarised content is labelled for what it is (`Added 12 Nov 2026`), never left bare where it could be read as a publication date.

### 4.5. Buttons & Controls

- **Hero primary** (`.hero-primary`): signal vermilion/orange rounded button (`--color-mark` fill, `--color-mark-ink` text, `50px` tall, `--radius`), paired with a bordered white `.hero-secondary` button.
- **Standard Button** (`.btn`): `--color-card` surface, 1px `--color-rule` border, `--radius`, 40px (44px on touch). **Primary** (`.btn.btn-primary`): `--color-mark` fill, `--color-mark-ink` text.
- **Icon Button** (`.icon-btn`): 36px square with `--radius-sm` (44px in the masthead and on coarse pointers), borderless, always with an `aria-label`.
- **Pager**: rounded clinical marks, the current one `--color-mark` and scaled 1.5; at `<= 40rem` a count (`1 / 12`) between two 44px buttons replaces them.
- Every clickable thing is a `<button>` or `<a>`; `:focus-visible` shows a 2px `--color-focus` ring (field-ink on the deep teal band); `:disabled` is 45% opacity.

### 4.6. Interactive & Kinetic Layer

Every interactive component obeys the Clinical Editorial invariants (tokens from `shared.css`, GPU-only transitions, instant fallback under `prefers-reduced-motion: reduce`):

- **Universal Command Palette (`⌘K` / `Ctrl+K`)**: Native `<dialog closedby="any">` (`dialog.cmd-dialog`) with `overscroll-behavior: contain` and Safari click-outside fallback (`shared.js`). Lazily indexes `projects.json`, `papers.json`, and page-registered commands (`window.NTWKKM.registerCommands`). Triggered via keyboard or `.cmd-trigger`.
- **12-Column Architectural Grid Blueprint (`G`)**: Non-interactive (`pointer-events: none`) overlay (`.swiss-grid-overlay`) showing 12 numbered columns (`01`–`12`, 4 on mobile) plus a live viewport/column telemetry HUD (`.swiss-grid-hud`).
- **Pointer-Reactive Hero**: On fine-pointer desktops without reduced motion, `.hero` smoothly interpolates `--field-pointer` (`±26px`) inside `.hero-field`'s `--foot` calculation without conflicting with scroll (`--field-shift`) or entrance (`--field-enter`). `#hero-count` and `#hero-blog-count` roll up on load with `tabular-nums`.
- **Homepage Navigation & Discovery**: Top 2px vermilion/orange `.page-progress-bar` (scroll-driven with JS fallback), desktop `.section-rail` (`01`–`04`, floating out-of-flow `.rail-label`, shown at `>= 94rem`), `#papers-section` inline keyword + `"Thai summary"` filter + `"Random"` button + `#paper-spotlight` `<dialog closedby="any">` preview with PMID copy, and `#works-section` full-width pill category tabs with subtle magnetic `.project-icon` micro-offset (`--mag-x`, `--mag-y`).
- **Research Reader Power Controls**: Local-first `localStorage` bookmarks (`ntwkkm_saved_papers`, `B` shortcut, `#saved-filter-btn` + vermilion marker in sidebar), Focus / Zen Reading Mode (`F` shortcut, `.focus-mode` hides sidebar and centers `68ch` prose), and Random Paper Discovery (`R` shortcut).

---

## 5. AI Agent Instruction Checklist

1. [ ] Use the Clinical Editorial tokens from `shared.css` (`--color-paper`, `--color-card`, `--color-ink`, `--color-accent`, `--color-field`, `--color-mark`, …). No literal colour and no literal `font-family` outside `shared.css`.
2. [ ] `var(--font-display)` for heads and item titles, `var(--font-body)` for UI and prose, `var(--font-thai)` for Thai; dates and counts take `tabular-nums`. Self-hosted fonts in `assets/fonts/` only.
3. [ ] Use `--radius-sm` / `--radius` / `--radius-lg` / `--radius-pill`, 1px `--color-rule` borders, and `--shadow-sm` / `--shadow-hover` elevation tokens consistently across cards and surfaces.
4. [ ] Keep filter strips (`grid-column: 1 / -1`, `white-space: nowrap`) and fixed chrome (`.section-rail`) free of overlap across all viewports.
5. [ ] Motion: never `transition: all`, animate only `transform`, `opacity`, colours, and shadows; every animation ends visible and has a `prefers-reduced-motion: reduce` fallback.
6. [ ] Responsive at 320, 768 and 1440, and both Light and Dark themes re-derived cleanly in `shared.css`.
7. [ ] Run `pnpm test && pnpm run lint && pnpm run test:browser` before shipping.
8. [ ] Every link that opens in a new tab (`target="_blank"`) MUST define `rel="noopener noreferrer"`.

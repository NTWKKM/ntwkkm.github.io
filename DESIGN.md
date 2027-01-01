# NTWKKM Design System & Guidelines (DESIGN.md)

Last updated: *2026-12-31* (Tactile Clinical Almanac & Workbench Redesign — Cool Slate Stock, Pale Printed Sheets, Self-Hosted Newsreader Serif, Signal Vermilion Needle, SVG Clinical Schematics Bento)

This document is the **core design guideline** for any AI agent or developer changing or creating interfaces in this repository (`index`, `blog`). Every UI change MUST follow it. The separately maintained `/pl/` sub-app follows its own guidelines in the private `NTWKKM/pl` repository.

---

## 1. Core Philosophy

- **Tactile Clinical Almanac & Workbench (Slate Stock + Printed Sheet + Signal Vermilion)**: cool slate reference stock (`--color-paper`), recessed workbench band (`--color-paper-2`), crisp pale printed sheets (`--color-sheet`), two rule weights (`--rule-hair: 1px`, `--rule-bar: 2px`), sharp 2px instrument corners, deep archival ink (`--color-ink`), clinical cobalt-slate secondary metadata (`--color-accent`), and signal vermilion (`--color-mark`) strictly as the brand mark, primary CTA, active needle, and primary schematic trace.
- **Stage Hero & Signature Workbench**: above-the-fold `5fr 7fr` Stage Hero pairing the display heading with `#hero-workbench`, an interactive Printed Sheet switching between `Latest dispatch` (live paper + Thai note + cycle control) and `Quick workbench` (1-click ER bedside tools + `⌘K`), grounded by a 3-cell tabular telemetry strip.
- **Streamlined Research & Balanced 3-Column Directory**: `#papers-section` opens directly with `.papers-head-bar` (`#specialty-jump-bar` + `#papers-pager`, headings visually hidden) above the 6-card paged ledger; `#works-section` sits on `--color-paper-2` with `#works-tabs` above a single unified 3-column Printed Almanac Sheet (`.almanac-sheet`, `6 : 6 : 7` rows across `Clinical & ER`, `Utilities & lab`, `Agent skills`, `Knowledge & notes`, and `Simulators & stats`).
- **Academic Printed Sheet Reader**: `blog.html` frames `article.article-view` on `--color-sheet` with a `2px` `--color-ink` top rule, a top `.article-meta-bar` ledger pairing article metadata with the compact Signal Vermilion `View on PubMed` CTA (duplicate bottom button removed), `Newsreader` serif title, and a vermilion-ruled **Key Clinical Points** callout box for `.section-clinical-relevance`. Desktop left sidebar scales to `320px` (`350px` at `>= 1440px` when open); a floating `#reader-rail` sits beside the sheet (`>= 1200px`, or `>= 960px` when `.sidebar-hidden`; hidden in `.focus-mode`; stacked below the article on tablet/mobile) housing sticky `#toc-container` and the Printed Almanac Sheet `#related-papers` (up to 5 papers with design/specialty + date and a `More in <Specialty>` footer action).
- **Accessible motion & dark mode**: GPU-only transitions (`transform`, `opacity`, colour — never `transition: all` or layout properties); full `prefers-reduced-motion: reduce` fallback; re-derived obsidian stock & charcoal sheet dark mode (`[data-theme="dark"]`).

---

## 2. Typography

- **Display** (`var(--font-display)`): Radio Canada Big, weight 700, sentence case, tracking `-0.03em`, line-height 0.96–1.05.
- **Editorial Serif** (`var(--font-serif)`): Newsreader variable Latin serif (400–600, self-hosted `assets/fonts/newsreader-latin.woff2`) for hero lead, featured paper titles, workbench dispatch titles, and reader article titles.
- **Body and labels** (`var(--font-body)`): Radio Canada 400 for prose, 500–600 for labels, captions, nav links and meta, sentence case, untracked.
- **Thai** (`var(--font-thai)`, also `.thai-text` / `lang="th"`): Sarabun 400 and 600 with line-height 1.75.
- **Dates, PMIDs and counts**: `font-variant-numeric: tabular-nums` (`.mono` and `<time>`); `var(--font-mono)` is the system monospace stack for PMIDs, telemetry figures, schematic labels, citations, and key hints.

Fonts are self-hosted woff2 files in `assets/fonts/`, declared by `@font-face` at the top of `shared.css` with `font-display: swap`. Do not add a `<link>` to an external font service. A new weight or script means a new file there, a matching `@font-face`, and its name in the `FONTS` list of `sw.js` (bump `FONTS_CACHE`).

Scale tokens (homepage): `--type-poster` (hero head, about 106px at 1440), `--type-display` (the hero figure), `--type-section` (h2, about 52px at 1440), `--type-title`, `--type-lead`, `--type-body`, `--type-small`. The reader keeps the legacy `--text-xs` to `--text-xl` names. Running text is never below 13px.

---

## 3. Color Palette & CSS Variables

All colours MUST be tokens declared in `shared.css` (`:root` and `[data-theme="dark"]`), in OKLCH. **No literal colour or `font-family` outside the token block**; `lint-css.js` enforces it.

### 3.1. Light

| Token | Value | Role |
| --- | --- | --- |
| `--color-paper` | `oklch(91.5% 0.011 248)` | cool slate reference stock (`#DEE4EC`) |
| `--color-paper-2` / `-3` | `oklch(88% …)` / `oklch(84% …)` | recessed workbench band, sidebar, wells |
| `--color-sheet` / `--color-card` | `oklch(98.8% 0.004 248)` | crisp pale printed sheet & reader sheet |
| `--color-ink` | `oklch(17% 0.024 250)` | deep archival blue-black ink |
| `--color-ink-2` | `oklch(29% 0.022 250)` | secondary copy & schematic axes |
| `--color-muted` | `oklch(42% 0.018 248)` | meta, captions (`>= 5.4:1` on paper & sheet) |
| `--color-rule` / `--color-rule-2` | `oklch(78.5% …)` / `oklch(26% …)` | `1px` hairline and `2px` firm rule bar |
| `--color-edge` | `oklch(58% 0.018 248)` | interactive control borders |
| `--color-accent` | `oklch(42% 0.155 255)` | clinical archival cobalt-slate secondary metadata |
| `--color-accent-soft` | `oklch(42% 0.155 255 / 0.09)` | schematic band & subtle study-design badge tint |
| `--color-field` / `-card` | `oklch(17% 0.024 250)` / `oklch(22% 0.024 250)` | dark archival ink closing colophon band |
| `--color-field-ink` | `oklch(96% 0.006 248)` | crisp light ink on dark colophon band |
| `--color-mark` / `-text` | `oklch(54.5% 0.215 29)` / `oklch(45.5% 0.195 29)` | signal vermilion brand mark, CTA, active tab needle & primary schematic trace |
| `--color-focus` | `oklch(45.5% 0.195 29)` | 2px keyboard focus ring (`--color-field-ink` on dark colophon) |
| `--color-grid-line` / `-fill` | `oklch(54.5% 0.215 29 / 0.22)` / `0.045` | 12-column architectural grid blueprint (`G`) |

### 3.2. Dark

Re-derived in `[data-theme="dark"]` as obsidian stock (`oklch(14.5% 0.016 252)`) and charcoal printed sheets (`oklch(20% 0.019 252)`); see `shared.css` for exact values. Elevation is surface step and rule weight, never drop shadow.

### 3.3. Legacy aliases

`--bg-body`, `--bg-card`, `--text-main`, `--text-muted`, `--border`, `--primary`, `--accent-vermilion*`, `--accent-teal*` and the rest remain in `shared.css` as aliases of the Almanac tokens so `blog.css` keeps its roles. New work uses the `--color-*` names.

---

## 4. UI Components & Patterns

### 4.1. Cards, rows and surfaces

- **Radii & Elevation**: sharp instrument radii (`--radius-sm: 2px`, `--radius: 2px`, `--radius-lg: 3px`, `--radius-pill: 2px`), flat surfaces (`--shadow-sm/hover: none`), and two rule weights (`--rule-hair: 1px`, `--rule-bar: 2px`).
- **Hover**: rule accents shift to `--color-mark` (or `--color-ink`); links underline smoothly; external arrows nudge 2px up and right (disabled under `prefers-reduced-motion: reduce`).
- **Spacing**: `--space-*` (2 to 144px) on the homepage, the legacy `--s-*` 4px scale in the reader.

### 4.2. Navigation & Masthead

- **Homepage nav**: sticky slate frosted header (`64px`, `--color-glass`, `backdrop-filter: blur(10px)`, `1px` `--color-rule-2` bottom rule): left wordmark with vermilion square mark (`.wordmark--line`), right controls (`Search ⌘K`, `Research Blog`, `#theme-toggle`, GitHub).
- **Papers**: `.papers-head-bar` pairs `#specialty-jump-bar` (async counts from `data/blog/index.json`) with `#papers-pager` directly above the 6-card paged track (`.paper-card` on `--color-sheet` with `2px` `--color-rule-2` top bar). Headings remain `sr-only`.
- **Tools**: `#works-section` sits on `--color-paper-2` with `sr-only` heading, 5-category underline `#works-tabs` (`role="tablist"` linked to `#projects-container[role="tabpanel"]`), and the unified **3-column Printed Almanac Sheet** (`.almanac-sheet`, `6 : 6 : 7` rows).
- **Reader** (`blog.html`): slate sidebar (`--color-paper-2`, `320px` desktop / `350px` at `>= 1440px` when open), Academic Printed Sheet (`article.article-view` on `--color-sheet`, `2px` `--color-ink` top rule, top `.article-meta-bar` ledger with compact Signal Vermilion `View on PubMed` CTA and no duplicate bottom button, `Newsreader` title, vermilion-ruled **Key Clinical Points** box), and floating `#reader-rail` (`>= 1200px`, or `>= 960px` when `.sidebar-hidden`; hidden in `.focus-mode`; stacked below the article on tablet/mobile) with sticky `#toc-container` and Printed Almanac Sheet `#related-papers` (up to 5 papers with design/specialty + date and `More in <Specialty>` footer action).
- **Favicons / PWA icons**: signal vermilion SVG favicon (`#D9241B` rounded square, `#F8FAFC` letter); `manifest.json` background and theme colours match `--color-paper` (`#DEE4EC`).

### 4.3. Badges and Chips

- Specialty chips (`.tag-badge`) take `--color-accent` text; status labels (`.project-status`) use `2px` sharp borders; active filter tabs (`.workbench-tab`, `.works-tab`) display a `2px` `--color-mark` underline needle.
- All labels stay sentence case and untracked (no `text-transform: uppercase` or positive letter-spacing on labels).

### 4.4. AI Provenance Note

- Any block of AI-written text carries one `.ai-note` line: `--text-sm`, `--color-muted`, sentence case, no icon, no tint.
- Dates beside AI-summarised content are labelled (`Added 12 Nov 2026`).

### 4.5. Buttons & Controls

- **Hero primary** (`.hero-primary`): signal vermilion button (`--color-mark` fill, `--color-mark-ink` text, `46px` tall, `2px` radius), paired with a `--color-sheet` bordered `.hero-secondary` button.
- **Standard Button** (`.btn`): transparent/sheet surface, `1px` `--color-rule` border, `2px` radius, `40px` (`44px` on touch). **Primary** (`.btn.btn-primary`): `--color-mark` fill, `--color-mark-ink` text.
- **Icon Button** (`.icon-btn`): `36px` square (`44px` in masthead and on coarse pointers), borderless, always with an `aria-label`.
- **Pager**: square marks, active one `--color-mark`; at `<= 40rem` a count (`1 / 12`) between two `44px` buttons replaces them.
- Every clickable element uses `<button>` or `<a>`; `:focus-visible` shows a `2px` `--color-focus` ring (`--color-field-ink` on dark colophon); `:disabled` is 45% opacity.

### 4.6. Interactive & Kinetic Layer

- **Universal Command Palette (`⌘K` / `Ctrl+K`)**: Native `<dialog closedby="any">` (`shared.js`).
- **12-Column Architectural Grid Blueprint (`G`)**: Non-interactive overlay (`.swiss-grid-overlay`).
- **Interactive Stage Hero Workbench (`#hero-workbench`)**: Keyboard-accessible 2-tab switcher (`ArrowLeft`/`ArrowRight`/`Home`/`End`) between `Latest dispatch` (with `1 / 12 Next paper` cycling) and `Quick workbench` (4 bedside ER tools + `⌘K`).
- **Homepage Navigation & Discovery**: Top `2px` `.page-progress-bar`, desktop `.section-rail` (`01`–`04`, flips `.is-on-field` only on `#close-section`), `#paper-spotlight` preview dialog, and `#works-section` category tabs filtering `.project-group` / `.almanac-col` rows across the 3-column sheet.
- **Research Reader Power Controls**: Local-first bookmarks (`ntwkkm_saved_papers`, `B`), Focus Mode (`F`, collapses sidebar grid column cleanly), and Random Paper (`R`).

---

## 5. AI Agent Instruction Checklist

1. [ ] Use Almanac tokens from `shared.css` (`--color-paper`, `--color-paper-2`, `--color-sheet`, `--color-ink`, `--color-accent`, `--color-mark`, `--color-field`). No literal colour and no literal `font-family` outside `shared.css`.
2. [ ] `var(--font-display)` for structural heads, `var(--font-serif)` for editorial titles/lead, `var(--font-body)` for UI/labels, `var(--font-thai)` for Thai; dates/PMIDs/counts use `tabular-nums`. Self-hosted fonts in `assets/fonts/` only.
3. [ ] Keep flat surfaces (`--shadow-sm/hover: none`), sharp `2px` radii, and two rule weights (`--rule-hair: 1px`, `--rule-bar: 2px`).
4. [ ] Zero uppercase tracked labels, zero middle dots in prose/meta, and zero horizontal overflow at `320px`.
5. [ ] Motion: never `transition: all`, animate only `transform`, `opacity`, and colours; include `prefers-reduced-motion: reduce` and `forced-colors: active` fallbacks.
6. [ ] Responsive at `320`, `768`, `1280`, and `1440`, in both Light and Dark themes.
7. [ ] Run `pnpm test && pnpm run lint && pnpm run test:browser` before shipping.
8. [ ] Every external link with `target="_blank"` MUST define `rel="noopener noreferrer"`.

# ARCHITECTURE.md — NTWKKM Personal Website

**Last Updated:** 2027-01-01

## Overview

Static personal website hosted on GitHub Pages (`ntwkkm.github.io`). Serves as a professional portfolio for an Emergency Medicine physician & Clinical Informatics developer.

## Pages & Core Files

| File | Purpose |
| --- | --- |
| `index.html` / `index.css` / `index.js` | Homepage — dated paper ledger + tools index grouped by category |
| `blog.html` / `blog.css` / `blog.js` | Research reader — docked paper list, facets, one paper at a reading measure |
| `pl/index.html` | `[NEW]` NTWKKM Knowledge Vault — Auto-synced from private `NTWKKM/pl` |
| `reader-core.js` | The reader's pure logic (search scoring, highlighting, summary parsing, citations); no DOM access, loaded before `blog.js` and unit tested under Node |
| `package.json` / `pnpm-lock.yaml` | Development tooling only (pinned Puppeteer, `test` / `test:browser` / `lint` scripts); excluded from the published site |
| `manifest.json` | `[NEW]` PWA manifest — installable web app experience |
| `sw.js` | `[NEW]` Service Worker — offline caching and resilience |
| `_config.yml` | `[NEW]` Jekyll build config — excludes internal docs and metadata |
| `shared.js` | Shared utilities (fetch with retry, error/skeleton UI, a11y announcer, theme, service worker registration) |
| `assets/fonts/`, `assets/icons/` | Self-hosted woff2 fonts and PNG app icons |
| `shared.css` | Design tokens and `@font-face` rules (the only place colours and fonts are declared), reset, buttons, shared components |

## Data Flow

```text
n8n Automated (via GitHub API):
  ├── papers.json            → Pushed by Workflow 1 (pubmed-ai-web-notion)
  │                            AI-curated top 12 EM papers, merged with existing, cap 70
  │                            Triggers: pages-build-deployment.yml (deploy only)
  └── latest_updates.json    → Pushed by Workflow 3 (notion-github-blog)
                               Latest 20 AI-summarized entries from Notion Ai-research DB
                               Triggers: process-blog-data.yml → auto-deleted after processing

GitHub Actions (process-blog-data.yml):
  ├── Merges latest_updates.json into the existing chunks (append-only, see Key Rules)
  ├── Deduplicates by Notion page ID, then by PMID
  ├── Keeps ≤200 posts per file → data/blog/research_chunk_*.json
  ├── Derives specialty + study design per post (taxonomy.js) → data/blog/index.json
  ├── Updates blog_index.json with relative paths
  └── Deletes latest_updates.json after successful processing

Static Data:
  ├── papers.json            → Paper slider data (index.html, automated by Workflow 1)
  ├── data/blog/index.json   → Hot list index (newest 3 chunks, ~42 KB gzipped) + full-corpus facet counts (auto-generated)
  ├── data/blog/index_archive.json → Frozen historical index rows (older chunks, loaded on demand, auto-generated)
  ├── data/blog/stats.json   → Lightweight (~1.1 KB) specialty counts read by index.html (auto-generated)
  ├── data/blog/research_chunk_*.json → Full records, fetched per paper on demand (auto-generated)
  ├── data/blog/pmids.json   → Every PMID held (about 18 KB), read by index.html for its summary links (auto-generated)
  ├── blog_index.json        → List of chunk paths, read by process_blog.js (auto-generated)
  └── projects.json          → Tool entries with `category`, `icon`, optional `status` (manually maintained)

Private Repository Synchronization (pl/):
  pl/ repository (Private):
    └── Triggers update-pl-site repository_dispatch on push
  GitHub Actions (pages-build-deployment.yml):
    ├── Clones private NTWKKM/pl repository using PAT_FOR_PL
    ├── Injects into pl/ subdirectory during build
    └── Deploys securely to GitHub Pages without exposing repo access
```

### Pipeline Chains

```text
Unified Daily Pipeline (05:30 Asia/Bangkok — Synchronous Sub-workflow Chain):
  WF1 (pubmed-ai-web-notion)
    ├── Commits papers.json (+ journal, design) via GitHub API → Deploy #1
    ├── Inserts unique new papers into Notion `research n8n` (exact PMID JSON filter)
    └── Calls WF2 (research-ai-notion, up to 15 papers/run)
          ├── Batch E-Fetch XML → Structured Thai summary + 3 clinical tags + `- **Source:**` metadata
          ├── Writes to Data Table `Notion-AI-Research` + Notion `Ai-research` + `index reserch`
          └── Calls WF3 (notion-github-blog)
                ├── Upserts latest_updates.json (Create → Edit on 422) → Triggers process-blog-data.yml → Deploy #2
                └── Sends 1 consolidated daily LINE digest with direct blog.html?pmid= summary links

On-Demand LINE Search (Main → WF1 `จาก main`):
  Main routes medical queries to WF1 → 90-day PubMed search + curation → Replies directly to LINE (never mutates papers.json or Notion)

Error Handling (`pubmed-pipeline-error-alert`):
  Bound via `settings.errorWorkflow` across WF1, WF2, WF3, and Main → Sends structured Asia/Bangkok failure alert to LINE
```

### Key Rules

- `latest_updates.json` — **Ephemeral.** Pushed by n8n (Workflow 3) via 422-safe Create/Edit upsert, deleted by GitHub Actions `rm -f` safety step (`if: always()`). Must never be committed long-term.
- `data/blog/research_chunk_*.json` — **Auto-generated, append-only.** A post stays in the chunk it was first written to; an update replaces it in place while preserving `first_seen` and backfilled PubMed bibliographic fields (`authors`, `journal`, `year`, `doi`); new posts go to the highest-numbered chunk until it holds 200, then a new chunk opens. Files whose content did not change are not rewritten, so a daily run touches one chunk. Order inside a chunk carries no meaning. Never edit manually.
- `data/blog/index.json` — **Auto-generated (Hot Index).** Holds only the newest `RECENT_CHUNKS = 3` chunks (401–600 newest papers, ~128 KB raw / ~42 KB gzipped) as `[id, title, timestampMs, pmid, chunkNumber, specialtyIdx[], designIdx, tags[], journal, year]` rows, plus full-corpus `totalCount`, `specialtyCounts`, `designCounts`, and `hasArchive`. Rebuild without new data: `node .github/scripts/process_blog.js --reindex`.
- `data/blog/index_archive.json` — **Auto-generated (Frozen Archive Index).** Holds older completed chunks (`chunk <= maxChunk - 3`). Untouched on daily runs until a new 200-paper chunk rolls over; fetched by `blog.html` only on demand (search, facet/saved filter, pagination past the hot window, or archived deep link).
- `data/blog/stats.json` — **Auto-generated.** Tiny (`~1.1 KB`) full-corpus count and per-specialty totals read by `index.html`'s `#specialty-jump-bar` so the homepage never downloads the post index.
- `data/blog/pmids.json` — **Auto-generated.** A sorted array of every PMID in the index. The homepage fetches it after the ledger has rendered and adds a `Read the Thai summary` link (`blog.html?pmid=`) to each paper the reader holds; if the file cannot be loaded the ledger is unchanged.
- `blog_index.json` — **Auto-generated.** Chunk paths (e.g., `data/blog/research_chunk_1.json`). The reader no longer fetches it; the processor does. Never edit manually.
- `projects.json` `icon` — a key of the `ICONS` map in `index.js`; an unknown key falls back to a generic icon. `category` groups the list in file order.
- `papers.json` — **Automated.** Merged by Workflow 1 (dedup by link + PMID, cap 70 items, carries `journal` and `design`, daily 05:30 ICT). Do not edit manually.
- `projects.json` — **Manual.** Edit directly to add/remove tools.

> **Deduplication (Dual-Layer):** The processing script (`process_blog.js`) uses a **primary** `Map<id, post>` strategy (Notion page ID) and a **secondary** `Set<pmid>` check. If a new entry has the same PMID as an existing post but a different Notion ID, it is skipped as duplicate content. This prevents the same PubMed paper from appearing multiple times when it gets re-processed through different Notion pages.

## n8n Automation Layer (Upstream)

Four n8n workflows inside folder `Powerd-pubmed-notion-github` (`QCXhhiqc8mhRELRA`) operate on a self-hosted n8n instance (`timezone: Asia/Bangkok`) and form the automated upstream research pipeline.

### Notion Database Topology

The system retains **3 distinct Notion databases** (with zero custom column dependencies beyond the original 6 properties in `Ai-research`) plus an n8n Data Table:

| Database | Notion Name | Role |
| --- | --- | --- |
| Source DB | `research n8n` | Raw paper intake (automated from WF1 + optional manual links) — WF1 writes, WF2 reads |
| Output DB | `Ai-research` | AI-processed papers with Thai summaries & embedded `- **Source:**` bibliographic line — WF2 writes, WF3 reads |
| Index Log | `index reserch` | PMID deduplication log — queried by exact JSON `or` filter on candidate PMIDs (no 100-row limit) |
| Audit Table | `Notion-AI-Research` | Built-in n8n Data Table storing full processed history and secondary PMID dedup index |

```text
Data chain: WF1 (05:30 ICT) → papers.json + research n8n → WF2 (Batch 15) → Ai-research + index reserch → WF3 → latest_updates.json + LINE Digest
```

### Workflow 1: `pubmed-ai-web-notion` (`cde3FAMb2qV3eYF3`) — Expert Curation

**Purpose:** Search PubMed for high-impact EM & Critical Care papers, curate top 10–12 clinically significant studies using title + journal + study type + abstract conclusion snippets, publish to `papers.json` and Notion `research n8n`, and chain into WF2.

| Property | Value |
| --- | --- |
| Schedule | Daily at `05:30` (`Asia/Bangkok`) **or** on-demand LINE query via `Main` (`จาก main`) |
| AI Model | `models/gemini-3.1-flash-lite` + `Structured Output Parser` (`autoFix: true`) |
| Auth | `PubMed NCBI Query Auth` (`httpQueryAuth`, zero plaintext API keys) |
| Search Scope | MeSH + core EM/CC journal query excluding `Case Reports[pt]`, `Letter[pt]`, `Editorial[pt]`, `Comment[pt]`, `Published Erratum[pt]`, and animal-only studies (`reldate=7`, `retmax=250`) |
| Output | `papers.json` (`date`, `title`, `comment`, `pmid`, `journal`, `design`, `link`) + Notion `research n8n` |

**Key Details:**
- **Trigger Isolation:** Ad-hoc searches triggered from LINE (`Main` → `จาก main`, 90-day window) branch at `Is LINE On-Demand Search?` to reply directly to LINE and stop without touching `papers.json` or Notion.
- **XML Sanitization & Grounding:** Strips inline PubMed XML tags (`<i>`, `<sub>`, `<sup>`) and decodes entities; joins LLM selections back against XML metadata by `PMID` so exact titles and NLM `<ISOAbbreviation>` journal names are never altered.
- **Scale-Proof Notion Dedup:** Queries `research n8n` with a targeted JSON `or` filter matching candidate `Pubmed` URLs by PMID instead of relying on unsorted 50-row title scans.

---

### Workflow 2: `research-ai-notion` (`cTApoXQDw074y0d6`) — Structured Summary Pipeline

**Purpose:** Summarize up to 15 unprocessed papers per run in Thai with structured study design, 25–40 word clinical relevance, 3 specific English clinical tags, and embedded bibliographic source metadata.

| Property | Value |
| --- | --- |
| Trigger | Integrated sub-workflow called synchronously at the end of WF1 (plus manual trigger) |
| AI Model | `models/gemini-3.1-flash-lite` + `Structured Output Parser` (`autoFix: true`, `onError: continueErrorOutput`) |
| Batch Size | Up to **15 papers per run** (covers all 12 daily curated papers + up to 3 manual additions in `research n8n`), `5s` rate-limit spacing |
| PubMed Fetch | Single authenticated batch `efetch.fcgi` call for all candidate PMIDs |

**AI & Metadata Output per Paper:**
1. Clean plain-text title (`<ArticleTitle>` stripped of inline XML tags/entities)
2. Structured Thai summary assembled into `Comment`:
   - `วัตถุประสงค์`, `วิธีการ`, `ผลลัพธ์และผลวิเคราะห์ทางสถิติ`
   - `Study Design` (9-value enum aligned 1:1 with `taxonomy.js`)
   - `Clinical Relevance` (25–40 words in Thai with actionable numbers/dosing for the reader's **Key Clinical Points** callout)
   - `Source` (`- **Source:** Authors | Journal (Year) | DOI: 10.xxxx/...`, extracted at build time by `process_blog.js` into `authors`, `journal`, `year`, `doi` without requiring new Notion columns)
3. Three non-generic English clinical tags (`[Subspecialty, Condition/Syndrome, Drug/Intervention/Tool]`; corpus-wide tags like `Emergency` / `Emergency Medicine` are explicitly forbidden and stripped)
4. Abstract-less editorials/letters (excluding clinical guidelines) are skipped from `Ai-research` while still logged to `index reserch` so they never clog future runs.

---

### Workflow 3: `notion-github-blog` (`h5JDlUamP1G5L9zr`) — GitHub Sync & Daily Digest

**Purpose:** Sync `Ai-research` updates to GitHub (`latest_updates.json`) and push one consolidated daily LINE digest.

| Property | Value |
| --- | --- |
| Trigger | Integrated sub-workflow called synchronously at the end of WF2 |
| Input | Notion `Ai-research` DB (latest 40 entries sorted by `Last edited time` descending) |
| Output | `latest_updates.json` (422-safe `Create` → `Edit` fallback; skipped if 0 new items and no recent Notion edits) + **1 daily LINE push** with direct `https://ntwkkm.github.io/blog.html?pmid=...` links |

---

### Workflow 4: `pubmed-pipeline-error-alert` (`LdcOMcptdFOGDwa2`) — Failure Alerting

**Purpose:** Bound as `settings.errorWorkflow` across WF1, WF2, WF3, and `Main`. Captures unhandled execution failures via `Error Trigger` and pushes a structured alert (workflow name, failed node, `Asia/Bangkok` timestamp, error message, execution URL) to LINE.

### Data Flow: Medical Research Pipeline

```mermaid
graph LR
    B["WF1: pubmed-ai-web-notion<br/>(Daily 05:30 ICT)"] -->|"papers.json (+ journal, design)"| G["GitHub Repo"]
    B -->|"PMID-deduped intake"| SRC["Notion<br/>research n8n"]
    B -->|"Calls"| A["WF2: research-ai-notion<br/>(Batch 15, Structured Output)"]
    SRC -.->|"Reads top 50"| A
    A -->|"Summaries + Source meta"| OUT["Notion<br/>Ai-research"]
    A -->|"Exact PMID JSON filter + write"| IDX["Notion<br/>index reserch + Data Table"]
    A -->|"Calls"| C["WF3: notion-github-blog"]
    OUT -.->|"Reads latest 40"| C
    C -->|"Upsert latest_updates.json"| G
    C -->|"1 message/day + blog links"| LINE["LINE Daily Digest"]
    G -->|"Triggers"| CI["GitHub Actions<br/>process-blog-data.yml"]
    CI -->|"Generates"| D["data/blog/*.json<br/>pmids.json"]
```

### External Services

| Service | Role |
| --- | --- |
| **PubMed API** | Authenticated E-Search + batch E-Fetch (`PubMed NCBI Query Auth`) for discovery, abstracts, NLM journal abbreviations, authors, year, and DOI |
| **Gemini 3.1 Flash Lite** | Structured clinical curation (WF1) and structured Thai summarization with `autoFix` output parsers (WF2) |
| **Notion** | Human-editable research CMS (`research n8n`, `Ai-research`, `index reserch`) |
| **LINE Messaging API** | Daily consolidated research digest + ad-hoc search replies + centralized failure alerts |
| **GitHub API** | Direct file commits (`papers.json`, 422-safe `latest_updates.json`) |

## NTWKKM Knowledge Vault (`pl/`)

The NTWKKM Knowledge Vault is an automated, dynamic resource hub and clinical informatics dashboard hosted in a separate private repository (`NTWKKM/pl`) and securely aggregated into the main site at build time.

### System Components

1. **Frontend Interface:** Built with vanilla HTML/CSS/JS, enforcing professional accessibility standards (WCAG 2.1) and dynamic theming. Features passcode authentication securely hashed client-side via Web Crypto API.
2. **Workflow Visualization:** Client-side viewer rendering automated n8n workflows using Cytoscape.js and Dagre algorithms from JSON payloads.
3. **Automated Data Pipeline:** Bookmarking and external link management is fully automated via an n8n workflow leveraging Google Gemini for AI formatting and deduplication.

### Security & Maintenance Protocols

- **Build-Time Aggregation (`pages-build-deployment.yml`):** Utilizes a scoped Personal Access Token (PAT) to clone the private `NTWKKM/pl` repository into the `pl/` subdirectory during the GitHub Actions deployment phase. The frontend UI and code logic function natively at `ntwkkm.github.io/pl/` without exposing the original repository structure.
- **Cross-Repository Synchronization:** The `trigger-main-website-and-process-auth.yml` workflow in the private `pl` repository sends a `repository_dispatch` payload to this main repository upon any push, triggering an automated rebuild.
- **Stateless Execution:** Fetches data directly from GitHub infrastructure (Tree API), ensuring real-time accuracy and high availability without a backend database.

## CI/CD Workflows

| Workflow | Trigger | Concurrency Group | Purpose |
| --- | --- | --- | --- |
| `process-blog-data.yml` | Push to `latest_updates.json` or manual | `blog-data-processing` | Merge, deduplicate, chunk blog data. Runs on `main` only and starts from its tip. Rebases onto `main` before pushing, up to 3 attempts; an aborted rebase never carries into the next attempt. If n8n pushed a new `latest_updates.json` meanwhile, that batch is kept for the run its push queued. Hands the pushed SHA to the deploy, which tests and builds exactly that commit |
| `pages-build-deployment.yml` | Push to `main`, manual, `repository_dispatch`, or called with an optional `ref` | `pages` | Run `browser-test.yml` as a gate, then build (both check out `ref` when given, else the triggering commit), fetch private `pl` repo, and deploy to Pages |
| `browser-test.yml` | Pull request, manual, or called by the deploy workflow | none | Unit tests, CSS lint, browser tests; a failure stops the deploy |
| `update-readme.yml` | Push to `main` (ignores `README.md`, `latest_updates.json`) | `readme-update` | Auto-generate repository tree in README |

> **Concurrency:** All workflows use `cancel-in-progress: false` to ensure sequential execution. This prevents deployment conflicts when multiple n8n commits arrive in quick succession.

### CI Scripts

| Script | Purpose |
| --- | --- |
| `.github/scripts/process_blog.js` | Merge `latest_updates.json` into append-only chunks, extract embedded `- **Source:**` bibliographic metadata (`authors`, `journal`, `year`, `doi`) while preserving backfilled metadata across Notion edits, strip inline PubMed XML tags, deduplicate by Notion ID (primary) + PMID (secondary), and write the chunk-aligned split index (`data/blog/index.json` hot 3 chunks + `data/blog/index_archive.json` frozen older chunks + `data/blog/stats.json`), `data/blog/pmids.json`, and `blog_index.json`. Exits non-zero on unparseable input. `--reindex` rebuilds the indexes only; `--dedupe` removes duplicate records |
| `.github/scripts/backfill_pubmed_meta.js` | Idempotent batch PubMed `efetch` enrichment script (180 PMIDs/request) populating `authors`, `journal`, `year`, and `doi` across `data/blog/research_chunk_*.json` and `journal` + `design` across `papers.json` |
| `.github/scripts/taxonomy.js` | Fixed specialty list (multi-label, from tags then title) and study-design list (from the `Study Design:` summary line; when a summary has none, from wording in the title that names a design outright). Append new entries at the end: the index stores positions |
| `.github/scripts/process_blog.test.js` | Unit tests for merge, chunking, index and taxonomy: `node --test .github/scripts/*.test.js` (run by `browser-test.yml`) |
| `.github/scripts/reader-core.test.js` | Unit tests for `reader-core.js`, run by the same command |
| `.github/scripts/lint-css.js` | Fails on a literal colour or font family outside `shared.css`, and on a transition of `all`, `width`, `height`, `top` or `left` |
| `.github/scripts/test-browser.js` | Loads both pages at 320, 768 and 1440px in headless Chrome; fails on a page error, an empty list, a showing error state, or content past the viewport |
| `.github/scripts/generate_readme.js` | Generate repository file tree for README.md (collapses `data/blog/` to summary) |

> **Local tooling:** `pnpm-workspace.yaml` makes the repository its own pnpm root, so a `pnpm-workspace.yaml` in a parent folder (such as the home directory) cannot capture the install. It sets `allowBuilds: { puppeteer: false }`, matching CI's `--ignore-scripts`; run `pnpm exec puppeteer browsers install chrome` once before `pnpm test:browser`. The file is excluded from Jekyll and Vercel.

## Theming

All pages use `data-theme="light|dark"` on `<html>` with `localStorage.theme` persistence (`shared.js` also sets `<meta name="theme-color">` to the current `--bg-body`); first-time visitors inherit `prefers-color-scheme`. An inline script in `<head>` sets the attribute before first paint (no flash). Token values and usage rules live in `DESIGN.md`; `shared.css` is the only file that declares a colour or a font family.

## Frontend Architecture

- `shared.css` — tokens, reset, `.btn` / `.icon-btn`, skeleton and error states, offline pill, update bar, `<dialog>`, reduced motion.
- `index.css`, `blog.css` — layout only, tokens only.
- `shared.js` — `fetchWithFallback()` (retry with backoff, an 8 s limit on the wait for a response to start, `cache: 'no-cache'` revalidation instead of cache-busting query strings), `createErrorUI()` (retry callbacks dispatched by one delegated listener), `createSkeletonUI()`, `escapeHTML()`, `sanitizeURL()`, `debounce()`, announcer, theme toggle, service worker registration, plus the shared interactive layer (`window.NTWKKM`: Command Palette `⌘K`, 12-column Swiss Grid Blueprint `G`, and Safari `closedby="any"` light-dismiss fallback).
- `index.js`, `blog.js` — page logic, loaded as external files (cacheable, no inline handlers). `blog.js` takes its pure functions from `reader-core.js`.
- `shared.js` and `reader-core.js` also load under Node (their DOM start-up is skipped when there is no `document`), which is how the unit tests reach them.

All JSON data is escaped (`escapeHTML`) or protocol-checked (`sanitizeURL`) before DOM injection; both are defined only in `shared.js`.

## Homepage (index.html)

- **Interactive Almanac Stage Hero (`#hero-section`):** `5fr 7fr` grid pairing `h1#hero-title` and CTAs with `#hero-workbench` (keyboard-accessible `Latest dispatch` / `Quick workbench` switcher and 3-cell tabular telemetry strip).
- **Research Almanac (`#papers-section`):** Streamlined `.papers-head-bar` combining async `#specialty-jump-bar` (`data/blog/stats.json`, ~1.1 KB) and `#papers-pager` directly above the native CSS `scroll-snap` horizontal track (`#paper-container`, 6 Printed Sheet cards per page; headings `sr-only`).
- **Clinical Systems & Tools Workbench (`#works-section`):** Recessed `--color-paper-2` band with `sr-only` heading, 5-category WAI-ARIA `#works-tabs` linked to `#projects-container[role="tabpanel"]`, and a unified balanced 3-column Printed Almanac Sheet (`.almanac-sheet`: `6 : 6 : 7` rows across `Clinical & ER`, `Utilities & lab`, `Agent skills`, `Knowledge & notes`, and `Simulators & stats`).

## Research Reader (blog.html)

- **Two-tier index-first loading:** start-up fetches only the hot `data/blog/index.json` (newest 3 chunks, ~128 KB raw / ~42 KB gzipped, carrying full-corpus facet counts) and the one chunk holding the open paper. `data/blog/index_archive.json` (older frozen chunks) loads on demand when the reader searches, applies a filter, paginates past the hot window, or follows an archived deep link; full-text chunks load only on the first typed search character and are cached in memory.
- **Facets:** Specialty (multi-select, OR) and Study design (single-select), folded behind the "Topics" control. Counts come from the index. Raw AI tags stay visible on each paper; clicking one searches for it.
- **Search:** every term must appear as a substring (AND). Title hits rank above tag/PMID/specialty hits, above summary-only hits; ties stay newest first. Until the chunks arrive the status line reads "by title and tag".
- **URL state:** `?id=` (paper), `?q=` (search), `?cat=` (specialty ids, comma-separated), `?design=` (design id), `?pmid=` (open by PMID). Legacy `?tag=` links are read as a search. Opening a paper pushes history; filter changes replace it.
- **Default paper:** with no `id`, the first paper of the current list opens (ADR-010). An `id` or `pmid` that matches no paper also opens the first paper, under a notice (`#route-notice`) saying the linked paper is not held, with a PubMed link when a PMID was given (ADR-022).
- **Summary sections:** `parseSummary()` in `blog.js` turns the AI summary into Objective / Methods / Results / Study design / Clinical relevance. A line is a heading only when a known label (Thai or English) is followed by a colon.
- **Citation:** Vancouver, APA, BibTeX, Markdown, built from PubMed bibliographic fields (`authors`, `journal`, `year`, `doi`, `pmid`) stored in each chunk record, degrading gracefully to title + PMID when any field is absent.
- **Share:** `#share-btn` (toolbar) and `#mob-nav-share` (bottom bar) send a clean `?id=` link (the reader's search and filters left out) with the paper title. Where the Web Share API exists the system share sheet opens (LINE, Messages, mail); elsewhere the title and link go to the clipboard, and a refused clipboard falls back to a `prompt()` holding the link.
- **List:** 20 per page; the page follows the open paper when stepping with the arrow buttons or ← / → keys. `/` focuses search, `Esc` closes the drawer.
- **Layout:** ≥900px the list is docked as a fixed rail beside `.main-content` (`320px` desktop, `350px` at `>= 1440px` when `:not(.sidebar-hidden):not(.focus-mode)`) and can be folded (revealing `.toolbar-home`, then `#sidebar-open-btn`, at the left of `.reader-toolbar`); below that it is an off-canvas drawer (`inert` while closed), `.toolbar-home` surfaces navigation in the top bar, and Papers / Prev / Cite / Share / Next move to a bottom bar. While the drawer is open the article and the bottom bar are `inert`; closing it returns focus to the control that opened it.
- **Article meta bar & floating right rail:** `.article-meta-bar` sits above `#post-title`, pairing metadata with the single compact `#post-link` (`View on PubMed`) CTA (the duplicate bottom button was removed; `44px` hit target on `pointer: coarse`). Beside `article.article-view`, `.reader-grid` mounts `aside#reader-rail` with sticky `.reader-rail-inner` holding `#toc-container` and `#related-papers` (`#related-footer`). Breakpoints: floating right rail at `>= 1200px` with sidebar open (`740px / 280px`; `760px / 304px` at `>= 1440px`), `>= 960px` when `.sidebar-hidden` (`760px / 292px`), hidden in `.focus-mode`, and stacked below the article on tablet/mobile.
- **Related papers & rail sync:** `selectRelatedPapers()` in `reader-core.js` ranks candidates tag-first (`score >= 2`), then backfills with newest same-specialty papers (`score === 1`) up to 5 items. In `blog.js`, `syncReaderRail()` updates `#reader-rail` visibility across `generateToC()`, `paintArticleShell()`, and `clearArticle()`; `renderRelated()` outputs `.related-kind` (design/specialty) + date and a `.related-footer` `More in <Specialty>` button wired via delegated `[data-related-spec]` click handling to apply the specialty filter.
- **Provenance and date:** a line above the summary states that it was written by AI from the PubMed abstract. The date reads `Added <date>`: when the paper entered the library, not when it was published.
- **Reader power controls:** Local-first `localStorage` bookmarks (`ntwkkm_saved_papers`, `B` shortcut, `#saved-filter-btn` + red square marker in list), Focus / Zen Reading Mode (`F` shortcut, `.focus-mode` hides sidebar and centers `68ch` prose), Random Paper Discovery (`R` shortcut), and Command Palette (`⌘K`).

## Caching & Offline Resilience

Service worker `sw.js` (cache version `v13`):

- **Handles only this repo's files:** the shell (`/`, `index.*`, `blog.*`, `shared.*`, `reader-core.js`, `manifest.json`) and the data (`papers.json`, `projects.json`, `data/blog/*`). `/blog` is treated as `/blog.html`, the extensionless address GitHub Pages also serves. Its scope is `/`, which also covers sibling project sites (`/pl/`, `/er-hub/`, ...); those requests pass through untouched.
- **Network-first with a 4 s timeout, cache fallback** for both groups. Readers get current code and data when the network answers within 4 s. A slower response is still used to refresh the cache, but that load is served from the cached copy, so a reader on a slow connection can see the previous version while online. Offline readers get the last good copy (papers whose chunk was fetched before); `papers.json` and `projects.json` are precached at install.
- **Cache keys drop the query string**, so no parameter can create duplicate entries.
- **Fonts:** seven self-hosted woff2 files in `assets/fonts/` (`radio-canada-big-latin`, `radio-canada-latin`, `newsreader-latin`, and four `sarabun` files), declared by `@font-face` in `shared.css`. Precached at install and served cache-first from `ntwkkm-fonts-v4`. No request leaves this origin for fonts.
- **Updates:** the worker activates immediately. The first time a tab gains a controller nothing is shown; any later controller change in that tab shows a "A new version is ready / Reload" bar. It never reloads by itself.
- Bump `VERSION` in `sw.js` when the shell file list changes.

## Sharing and Crawlers

Both pages carry `og:image` (`assets/og.png`, 1200×630) and a large-image Twitter card. `robots.txt` allows everything except `/pl/` and names `sitemap.xml`, which lists the two pages. Papers are not separate URLs, so a shared `blog.html?id=` link previews as the reader, not as that paper.

## PWA

`manifest.json`: installable, `theme_color` `#DEE4EC`, PNG icons in `assets/icons/` (192 and 512, each with a full-bleed maskable variant). Both pages link `assets/icons/apple-touch-icon.png` (180px) for the iOS home screen. Orientation is not locked. The browser-tab favicon stays an inline SVG.

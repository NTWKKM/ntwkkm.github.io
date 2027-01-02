# NTWKKM | Emergency Medicine & Clinical Informatics

> **Personal Website, Clinical Informatics Knowledge Base, and Medical Research Portal**  
> 🌐 **Live Website:** [ntwkkm.github.io](https://ntwkkm.github.io/)

---

## 🩺 Overview

A unified portfolio and clinical tool hub for an **Emergency Medicine Physician & Clinical Informatics Developer**. Built with a local-first, offline-capable architecture designed for rapid clinical reference and automated medical literature aggregation.

---

## ✨ Key Features & Portals

- **📑 Automated Medical Literature Feed (`index.html`)**: Daily `05:30 ICT` curation of high-impact Emergency Medicine & Critical Care publications from PubMed via n8n, displaying NLM journal abbreviations, study design badges (`RCT`, `Cohort`, `Systematic review`, `Guideline`), Thai clinical commentary, and instant `Read the Thai summary` cross-links.
- **📝 Research Reader & Clinical Almanac (`blog.html`)**: 1,665+ structured Thai research summaries synchronized and chunked from Notion, featuring specialty & study-design filtering, instant journal/year/keyword search, a sticky Table of Contents & tag-ranked **Related Papers** rail, local-first bookmarks, and complete academic **Vancouver, APA, BibTeX & Markdown** citations (authors, journal, year, DOI, PMID).
- **🛡️ NTWKKM Knowledge Vault (`/pl/`)**: Integrated knowledge repository and clinical informatics resource dashboard aggregated securely at build time.
- **⚡ Offline-First PWA**: Progressive Web App with Service Worker (`sw.js` `v16`) network-first caching, self-hosted variable typography (`Radio Canada`, `Newsreader`, `Sarabun`), zero cloud runtime dependencies, and resilient offline fallback states.
- **🎨 Tactile Clinical Almanac & Workbench**: Quiet Slate Stock & Pale Printed Sheet editorial design system with Signal Vermilion active needles, interactive Hero Workbench (`Latest dispatch` + `Quick workbench` + `⌘K` Command Palette), and balanced 3-column Printed Almanac directory across Light and Dark modes.

---

## 🚀 Projects & Clinical Systems

| Project | Category | Description | Link |
| :--- | :--- | :--- | :--- |
| **⚕️ ER Standing Order Hub** | Clinical & ER | Emergency standing orders & clinical protocols | [Launch Hub](https://ntwkkm.github.io/er-hub/) |
| **🩺 ER-PED Workstation** | Clinical & ER | Pediatric emergency calculator workstation | [Launch Workstation](https://ntwkkm.github.io/er-ped/) |
| **🦴 ER Ortho Atlas** | Clinical & ER | Offline-first ER orthopedic trauma atlas with SVG schematics & X-ray films | [Open Atlas](https://ntwkkm.github.io/erortho/) |
| **💊 Acetaminophen Tox** | Clinical & ER | Interactive nomogram & antidote protocol | [Open Calculator](https://acetatox.netlify.app/) |
| **🚑 MNRH Refer** | Clinical & ER | Inter-hospital emergency referral system | [Open Referral](https://mnrhrefer.vercel.app/) |
| **🕒 Stroke Protocol V1** | Clinical & ER | Archive version of acute ischemic stroke rtPA tools | [Open Tool](https://rtpamnrh.vercel.app/) |
| **🫁 VentSim** | Simulators & stats | Mechanical ventilator simulator | [Launch VentSim](https://ventsim.vercel.app/) |
| **💓 Shock Sim** | Simulators & stats | Hemodynamic changes & shock state visualizer | [Launch Shock Sim](https://shocksimulation.vercel.app/) |
| **🏥 Medical Stat Tool** | Simulators & stats | Interactive Shiny application for medical statistics and clinical research | [Launch Shiny App](https://ntwkkm-shinystat.hf.space/) |
| **📊 Med Statistics** | Simulators & stats | Easy online calculator for medical stats | [Open MedStat](https://medstat.app/) |
| **📋 Thai Hospital CPG** | Agent skills | Antigravity agent skill for Thai hospital CPG & bedside quick-guide generation | [View Repo](https://github.com/NTWKKM/thai-hospital-cpg) |
| **📈 ShinyStat Skills** | Agent skills | Antigravity agent skill & headless Python engine for clinical biostatistics | [View Repo](https://github.com/NTWKKM/shinystat-skills) |
| **⌚ Fitbit Analysis** | Agent skills | Antigravity agent skill & local-first Python pipeline for Fitbit health analytics | [View Repo](https://github.com/NTWKKM/fitbit-analysis) |
| **🛡️ NTWKKM Knowledge Vault** | Knowledge & notes | Clinical informatics dashboard & automated resource hub | [Open Vault](https://ntwkkm.github.io/pl/) |
| **🧪 Toxico Course Bookmarks** | Knowledge & notes | Toxicology course bookmarks & reference links | [View Bookmarks](https://ntwkkm.github.io/toxico/) |
| **☕ NTWK Coffee Science** | Knowledge & notes | Coffee science deep research notebook & analysis portal | [Launch Portal](https://ntwkkm.github.io/ntwcoff/) |
| **🔗 NTW Relay** | Utilities & lab | Cross-device clipboard & file handoff workspace with QR pickup | [Open Relay](https://ntwkkm.github.io/relay/) |
| **📐 Plumb_Line** | Utilities & lab | Automatic horizon leveling, clean cropping & photo framing utility | [Open Utility](https://ntwkkm.github.io/plumbline/) |
| **🎮 hello_world** | Utilities & lab | Interactive pixel world where your character shifts form across zones | [Enter World](https://ntwkkm.github.io/hello_world/) |

---

## 🛠️ Architecture & Tech Stack

- **Frontend Core**: Vanilla HTML5, CSS3 (OKLCH Almanac Tokens in `shared.css`, Zero Framework Overhead), Vanilla ES6+ JavaScript (`index.js`, `blog.js`, testable `reader-core.js`).
- **PWA & Offline Resilience**: Service Worker (`sw.js`), network-first with 4s timeout and cache fallback, scoped strictly to this repository's shell, self-hosted fonts, and data chunks.
- **Automated n8n → Notion → GitHub Research Pipeline (`Powerd-pubmed-notion-github`)**:
  - **PubMed Expert Curation (`pubmed-ai-web-notion`)**: Daily `05:30 ICT` MeSH/journal-filtered E-Search & XML E-Fetch (`PubMed NCBI Query Auth`) curated via Gemini structured output into `papers.json` (with `journal` and `design` metadata) and Notion `research n8n`, while isolating ad-hoc LINE searches.
  - **Structured Summary & Metadata Pipeline (`research-ai-notion` → `notion-github-blog`)**: Batch PubMed XML retrieval (up to 15 papers/run) generating structured Thai summaries, 25–40 word **Key Clinical Points**, 3 non-generic clinical tags, and embedded bibliographic source metadata (`authors`, `journal`, `year`, `doi`), merged by GitHub Actions (`.github/scripts/process_blog.js`) into append-only chunks (`data/blog/research_chunk_*.json`), a two-tier hot/archive index (`data/blog/index.json` ~42 KB gzipped + on-demand `data/blog/index_archive.json` + 1.1 KB `data/blog/stats.json`), and `data/blog/pmids.json`, followed by a single daily LINE digest and guarded by `pubmed-pipeline-error-alert`.
- **Verification Gate**: Node.js unit tests (`.github/scripts/*.test.js`), strict CSS token/motion linter (`lint-css.js`), and multi-viewport Puppeteer browser assertions (`test-browser.js` at `320px`, `768px`, and `1440px`) gating every GitHub Pages deployment.
- **Security & Privacy**: Zero-PHI enforcement, n8n credential-store secret isolation, and strict Content Security Policies.

---

[--- REPOSITORY-TREE-START ---]

📂 Repository Contents (File Structure)

This content reflects the repository structure (updated by GitHub Actions):

```text
|-- assets /
|   |-- fonts /
|   |   |-- newsreader-latin.woff2
|   |   |-- radio-canada-big-latin.woff2
|   |   |-- radio-canada-latin.woff2
|   |   |-- sarabun-latin-400.woff2
|   |   |-- sarabun-latin-600.woff2
|   |   |-- sarabun-thai-400.woff2
|   |   `-- sarabun-thai-600.woff2
|   |-- icons /
|   |   |-- apple-touch-icon.png
|   |   |-- icon-192.png
|   |   |-- icon-512.png
|   |   |-- icon-maskable-192.png
|   |   `-- icon-maskable-512.png
|   `-- og.png
|-- data /
|   `-- blog /
|       `-- (Chunked JSON files)
|-- design-system /
|   `-- ntwkkm /
|       |-- MASTER.md
|       |-- tokens.css
|       `-- tokens.json
|-- soul /
|   `-- audit_and_fix.md
|-- _config.yml
|-- .gitignore
|-- .vercelignore
|-- ARCHITECTURE.md
|-- blog_index.json
|-- blog.css
|-- blog.html
|-- blog.js
|-- Braun-theme.md
|-- CONTEXT.md
|-- DESIGN.md
|-- index.css
|-- index.html
|-- index.js
|-- manifest.json
|-- papers.json
|-- pnpm-workspace.yaml
|-- projects.json
|-- reader-core.js
|-- README.md
|-- robots.txt
|-- shared.css
|-- shared.js
|-- sitemap.xml
`-- sw.js
```

[--- REPOSITORY-TREE-END ---]

---

© 2025–2027 [NTWKKM](https://github.com/NTWKKM). All Rights Reserved. Dynamically Indexed and Hosted by GitHub Pages.

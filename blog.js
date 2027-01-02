// blog.js - research reader
//
// Data model: the list is driven by data/blog/index.json (one compact row per
// paper, built by .github/scripts/process_blog.js). The full record of a paper
// lives in a chunk file that is fetched only when that paper is opened, or
// when the reader starts a full-text search.
'use strict';

const PAGE_SIZE = 20;
const INDEX_URL = './data/blog/index.json';
const ARCHIVE_INDEX_URL = './data/blog/index_archive.json';
const chunkUrl = n => `./data/blog/research_chunk_${n}.json`;
const MOBILE = window.matchMedia('(max-width: 899px)');
const $ = id => document.getElementById(id);
// Pure logic lives in reader-core.js so it can be unit tested.
const { tokenize, scorePost, highlightText, inline, parseSummary, generateCitation, selectRelatedPapers } = readerCore;
// Same text as the #empty-state paragraph in blog.html.
const EMPTY_HINT = 'Choose from the list on the left to view full details.';

const SAVED_STORAGE_KEY = 'ntwkkm_saved_papers';

function loadSavedSet() {
    try {
        const raw = JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
        return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch (e) {
        return new Set();
    }
}

function persistSavedSet(set) {
    try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (e) { /* private mode */ }
}

const state = {
    posts: [],            // newest first (hot index initially, full corpus once archive loads)
    byId: new Map(),
    specialties: [],      // [{ id, label }]
    designs: [],          // [{ id, label }]
    totalCount: 0,
    specialtyCounts: null,
    designCounts: null,
    hasArchive: false,
    archiveLoaded: false,
    archiveLoading: false,
    archivePromise: null,
    filtered: [],
    page: 1,
    query: '',
    specs: new Set(),     // selected specialty indexes (OR)
    design: -1,           // selected design index, -1 = any
    saved: loadSavedSet(),
    savedOnly: false,
    focusMode: false,
    currentId: null,
    chunks: new Map(),    // chunk number -> Promise<Map<id, record>>
    fullText: null,       // Map<id, lowercased summary> once loaded
    fullTextLoading: false,
};

const isFiltering = () => Boolean(state.query || state.specs.size || state.design !== -1 || state.savedOnly);

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
function rowToPost([id, title, ts, pmid, chunk, spec, design, tags, journal = '', year = '']) {
    const date = ts
        ? new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';
    const labels = spec.map(i => state.specialties[i]?.label || '');
    return {
        id, title, ts, pmid, chunk, spec, design, tags, journal, year, date,
        authors: '',
        doi: '',
        iso: ts ? new Date(ts).toISOString() : '',
        titleLc: title.toLowerCase(),
        hay: [title, pmid, journal, year, ...tags, ...labels].join(' ').toLowerCase(),
    };
}

function loadChunk(n) {
    if (!state.chunks.has(n)) {
        const promise = fetchWithFallback(chunkUrl(n)).then((records) => {
            if (!Array.isArray(records)) throw new Error(`Chunk ${n} unavailable`);
            return new Map(records.map(r => [r.id, r]));
        });
        // A failed chunk must not stay cached, or a retry could never succeed.
        promise.catch(() => state.chunks.delete(n));
        state.chunks.set(n, promise);
    }
    return state.chunks.get(n);
}

/**
 * Load older index rows (data/blog/index_archive.json) on demand when the
 * reader searches, filters, paginates past the recent window, or opens an
 * archived deep link. Initial boot downloads only the ~43 KB hot index.
 */
function ensureArchiveIndex() {
    if (state.archiveLoaded || !state.hasArchive) return Promise.resolve();
    if (state.archivePromise) return state.archivePromise;
    state.archiveLoading = true;
    renderSearchStatus();
    state.archivePromise = fetchWithFallback(ARCHIVE_INDEX_URL).then((archive) => {
        if (!archive || !Array.isArray(archive.posts)) throw new Error('Archive index unavailable');
        let added = 0;
        archive.posts.forEach((row) => {
            if (!row || !row[0] || state.byId.has(row[0])) return;
            const post = rowToPost(row);
            state.posts.push(post);
            state.byId.set(post.id, post);
            added++;
        });
        if (added > 0) {
            state.posts.sort((a, b) => b.ts - a.ts || (a.id < b.id ? -1 : 1));
        }
        state.totalCount = Math.max(state.totalCount, state.posts.length);
        state.archiveLoaded = true;
        renderFacets();
        applyFilters({ preservePage: true });
        const current = state.byId.get(state.currentId);
        if (current) renderRelated(current);
    }).catch((error) => {
        console.warn('[Reader] Archive index unavailable, showing recent papers only.', error);
    }).finally(() => {
        state.archiveLoading = false;
        state.archivePromise = null;
        renderSearchStatus();
    });
    return state.archivePromise;
}

/** Load every chunk once so search can look inside the summaries. */
async function ensureFullText() {
    if (state.fullText || state.fullTextLoading) return;
    state.fullTextLoading = true;
    renderSearchStatus();
    try {
        await ensureArchiveIndex();
        const numbers = Array.from(new Set(state.posts.map(p => p.chunk)));
        const maps = await Promise.all(numbers.map(loadChunk));
        const text = new Map();
        maps.forEach(map => map.forEach((record, id) => {
            text.set(id, String(record.property_comment || '').toLowerCase());
        }));
        state.fullText = text;
    } catch (error) {
        console.warn('[Search] Full text unavailable, searching titles and tags only.', error);
    } finally {
        state.fullTextLoading = false;
        if (state.query) applyFilters();
        else renderSearchStatus();
    }
}

// ---------------------------------------------------------------------------
// Filtering and search
// ---------------------------------------------------------------------------

/**
 * Every search term must appear as a substring. Title hits rank above tag
 * hits, which rank above hits found only in the summary; ties keep date order.
 */
function applyFilters({ preservePage = false } = {}) {
    const tokens = tokenize(state.query);
    const scored = [];

    for (const post of state.posts) {
        if (state.savedOnly && !state.saved.has(post.id)) continue;
        if (state.specs.size && !post.spec.some(i => state.specs.has(i))) continue;
        if (state.design !== -1 && post.design !== state.design) continue;

        let score = 0;
        if (tokens.length) {
            score = scorePost(post, tokens, state.fullText ? state.fullText.get(post.id) || '' : '');
            if (score === -1) continue;
        }
        scored.push({ post, score });
    }

    // Array.prototype.sort is stable, so equal scores stay newest first.
    if (tokens.length) scored.sort((a, b) => b.score - a.score);
    state.filtered = scored.map(s => s.post);

    if (!preservePage) {
        const at = state.filtered.findIndex(p => p.id === state.currentId);
        state.page = at === -1 ? 1 : Math.floor(at / PAGE_SIZE) + 1;
    } else {
        const total = (!isFiltering() && !state.archiveLoaded)
            ? Math.max(state.filtered.length, state.totalCount)
            : state.filtered.length;
        const maxPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        state.page = Math.min(Math.max(1, state.page), maxPages);
    }

    renderList();
    renderFacetState();
    renderSearchStatus();
    updateNavButtons();
}

// ---------------------------------------------------------------------------
// Sidebar rendering
// ---------------------------------------------------------------------------
function renderFacets() {
    let specCounts;
    let designCounts;
    if (!state.archiveLoaded && Array.isArray(state.specialtyCounts) && Array.isArray(state.designCounts)) {
        specCounts = state.specialtyCounts;
        designCounts = state.designCounts;
    } else {
        specCounts = state.specialties.map(() => 0);
        designCounts = state.designs.map(() => 0);
        state.posts.forEach((post) => {
            post.spec.forEach((i) => { specCounts[i]++; });
            if (post.design !== -1) designCounts[post.design]++;
        });
    }

    const chip = (kind, value, label, count) =>
        `<button type="button" class="filter-tag" data-${kind}="${value}" aria-pressed="false">${escapeHTML(label)} <span class="tag-count">${count}</span></button>`;

    $('filter-tags-container').innerHTML = state.specialties
        .map((s, i) => (specCounts[i] ? chip('spec', i, s.label, specCounts[i]) : '')).join('');
    $('design-tags-container').innerHTML = state.designs
        .map((d, i) => (designCounts[i] ? chip('design', i, d.label, designCounts[i]) : '')).join('');
}

function renderFacetState() {
    document.querySelectorAll('.filter-tag[data-spec]').forEach((el) => {
        el.setAttribute('aria-pressed', String(state.specs.has(Number(el.dataset.spec))));
    });
    document.querySelectorAll('.filter-tag[data-design]').forEach((el) => {
        el.setAttribute('aria-pressed', String(state.design === Number(el.dataset.design)));
    });
    const active = state.specs.size + (state.design !== -1 ? 1 : 0);
    const badge = $('active-filters-badge');
    badge.textContent = active ? String(active) : '';
    badge.hidden = !active;
    $('clear-filters').hidden = !active;
}

function syncSidebarLoadingUI() {
    const busy = Boolean(state.archiveLoading || state.fullTextLoading);
    const bar = $('sidebar-sync-bar');
    const dot = $('sync-dot');
    const list = $('sidebar-list');
    if (bar) bar.hidden = !busy;
    if (dot) dot.hidden = !busy;
    if (list) list.setAttribute('aria-busy', String(busy));
}

function renderSearchStatus() {
    syncSidebarLoadingUI();
    const totalNum = state.archiveLoaded ? state.posts.length : (state.totalCount || state.posts.length);
    const total = totalNum.toLocaleString('en-GB');
    const shown = state.filtered.length.toLocaleString('en-GB');
    const filtering = isFiltering();
    let text = filtering ? `${shown} of ${total} papers` : `${total} papers`;
    if (state.savedOnly) text += ' (saved)';
    if (state.archiveLoading) text += ', syncing archive';
    else if (state.query && state.fullTextLoading) text += ', scanning full text';
    else if (state.query && !state.fullText) text += ' by title and tag';
    $('result-count').textContent = text;
}

function syncBookmarkUI() {
    const savedBtn = $('saved-filter-btn');
    const badge = $('saved-count-badge');
    const bookmarkBtn = $('bookmark-btn');
    const count = state.saved.size;
    if (badge) {
        badge.textContent = String(count);
        badge.hidden = count === 0;
    }
    if (savedBtn) savedBtn.setAttribute('aria-pressed', String(state.savedOnly));
    if (bookmarkBtn) {
        const isSaved = Boolean(state.currentId && state.saved.has(state.currentId));
        bookmarkBtn.setAttribute('aria-pressed', String(isSaved));
        bookmarkBtn.setAttribute('aria-label', isSaved ? 'Remove paper from reading list' : 'Save paper to reading list');
        bookmarkBtn.title = isSaved ? 'Saved (press B to remove)' : 'Save paper (B)';
    }
}

function toggleBookmark() {
    if (!state.currentId) return;
    if (state.saved.has(state.currentId)) {
        state.saved.delete(state.currentId);
        announceToScreenReader('Removed paper from saved reading list');
    } else {
        state.saved.add(state.currentId);
        announceToScreenReader('Saved paper to reading list');
    }
    persistSavedSet(state.saved);
    triggerHaptic('light');
    syncBookmarkUI();
    if (state.savedOnly) applyFilters();
    else renderList();
}

function toggleFocusMode(force) {
    const next = typeof force === 'boolean' ? force : !state.focusMode;
    const app = $('app-container');
    if (next && MOBILE.matches && app?.classList.contains('sidebar-open')) {
        closeSidebar();
    }
    state.focusMode = next;
    app?.classList.toggle('focus-mode', next);
    const btn = $('focus-mode-btn');
    if (btn) btn.setAttribute('aria-pressed', String(next));
    syncSidebar();
    triggerHaptic('light');
    announceToScreenReader(next ? 'Focus reading mode enabled' : 'Focus reading mode disabled');
}

async function openRandomPaper() {
    if (!state.archiveLoaded && state.hasArchive) await ensureArchiveIndex();
    const pool = state.filtered.length ? state.filtered : state.posts;
    if (!pool.length) return;
    const candidates = pool.length > 1 ? pool.filter(p => p.id !== state.currentId) : pool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (!pick) return;
    triggerHaptic('light');
    loadArticle(pick, true, { direction: 'next' });
    if (MOBILE.matches) closeSidebar();
}

function renderList() {
    const list = $('sidebar-list');
    if (state.filtered.length === 0) {
        list.innerHTML = `
            <li class="list-empty">
                <p>No papers match.</p>
                <button type="button" class="btn" id="reset-search">Clear search and filters</button>
            </li>`;
        updatePagination();
        return;
    }

    const start = (state.page - 1) * PAGE_SIZE;
    list.innerHTML = state.filtered.slice(start, start + PAGE_SIZE).map((post) => {
        const specIdx = post.spec[0];
        const where = post.spec.length ? state.specialties[specIdx].label : '';
        const specAttr = post.spec.length ? ' class="list-spec"' : '';
        const savedMark = state.saved.has(post.id) ? '<span class="list-saved-dot" aria-hidden="true"></span><span class="sr-only">Saved: </span>' : '';
        return `
            <li><button type="button" class="article-list-item${post.id === state.currentId ? ' active' : ''}" data-id="${escapeHTML(post.id)}"${post.id === state.currentId ? ' aria-current="true"' : ''}>
                <span class="list-title">${savedMark}${highlightText(post.title, state.query)}</span>
                <span class="list-meta"><span class="mono">${escapeHTML(post.date)}</span><span${specAttr}>${escapeHTML(where)}</span></span>
            </button></li>`;
    }).join('');
    updatePagination();
}

function updatePagination() {
    const total = (!isFiltering() && !state.archiveLoaded)
        ? Math.max(state.filtered.length, state.totalCount)
        : state.filtered.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const first = total ? (state.page - 1) * PAGE_SIZE + 1 : 0;
    const last = Math.min(state.page * PAGE_SIZE, total);
    $('page-info').textContent = total ? `${first} to ${last} of ${total.toLocaleString('en-GB')}` : 'No results';
    $('prev-btn').disabled = state.page <= 1;
    $('next-btn').disabled = state.page >= pages;
}

async function changePage(delta) {
    const nextPage = state.page + delta;
    if (nextPage < 1) return;
    state.page = nextPage;
    document.querySelector('.sidebar-content').scrollTop = 0;
    if (!state.archiveLoaded && state.hasArchive && (nextPage - 1) * PAGE_SIZE >= state.filtered.length) {
        const loading = $('loading-indicator');
        const list = $('sidebar-list');
        if (list) list.innerHTML = '';
        if (loading) loading.hidden = false;
        try {
            await ensureArchiveIndex();
        } finally {
            if (loading) loading.hidden = true;
            renderList();
        }
    } else {
        renderList();
    }
}

// ---------------------------------------------------------------------------
// Article
// ---------------------------------------------------------------------------
function renderSummary(text) {
    const sections = parseSummary(text);
    if (!sections.length) return '<p class="summary-missing">No summary is stored for this paper.</p>';
    return sections.map((section, i) => {
        const body = section.paragraphs.filter(Boolean).map(p => `<p>${inline(p)}</p>`).join('');
        const key = section.title.toLowerCase().replace(/\s+/g, '-');
        return `
            <section class="research-section${key ? ` section-${key}` : ''}">
                ${section.title ? `<h2 class="sec-header" id="section-${i}">${section.title}</h2>` : ''}
                <div class="sec-content thai-text" lang="th">${body}</div>
            </section>`;
    }).join('');
}

/**
 * Tell the reader that the link they followed points at a paper this library
 * does not hold, instead of silently showing a different one.
 * @param {{ pmid?: string } | null} missing - null hides the notice
 */
function setRouteNotice(missing) {
    const notice = $('route-notice');
    notice.hidden = !missing;
    if (!missing) { notice.textContent = ''; return; }
    notice.textContent = 'The linked paper is not in this library. Showing the latest paper instead. ';
    if (/^\d+$/.test(missing.pmid || '')) {
        const link = document.createElement('a');
        link.href = `https://pubmed.ncbi.nlm.nih.gov/${missing.pmid}/`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = `Open PMID ${missing.pmid} on PubMed`;
        notice.appendChild(link);
    }
}

/**
 * @param {object} post
 * @param {boolean} pushHistory
 * @param {{ keepNotice?: boolean }} options - keepNotice: a retry of the same
 *   paper, which must not drop the "linked paper is not held" notice
 */
async function loadArticle(post, pushHistory = true, { keepNotice = false, direction = null } = {}) {
    if (!keepNotice) setRouteNotice(null);
    state.currentId = post.id;
    document.title = `${post.title} | Medical Research Blog`;

    const view = $('article-view');
    const container = $('formatted-summary-container');

    const paintArticleShell = () => {
        if (state.currentId !== post.id) return;
        $('empty-state').hidden = true;
        view.hidden = false;

        // The date a paper entered this library, plus its PubMed journal and year when known.
        $('post-date').textContent = post.date ? `Added ${post.date}` : '';
        $('post-date').dateTime = post.iso;
        const journalText = [post.journal, post.year ? `(${post.year})` : ''].filter(Boolean).join(' ');
        $('post-journal').textContent = journalText;
        $('post-journal').hidden = !journalText;
        $('post-id').textContent = post.pmid ? `PMID ${post.pmid}` : '';
        $('post-id').hidden = !post.pmid;
        $('post-design').textContent = post.design !== -1 ? state.designs[post.design].label : '';
        $('post-design').hidden = post.design === -1;
        $('reading-time').hidden = true;
        $('post-title').textContent = post.title;

        $('post-tags').innerHTML =
            post.spec.map(i => `<button type="button" class="tag-badge" data-spec="${i}">${escapeHTML(state.specialties[i].label)}</button>`).join('') +
            post.tags.map(tag => `<button type="button" class="tag-link" data-tag="${escapeHTML(tag)}">${escapeHTML(tag)}</button>`).join('');

        const link = $('post-link');
        const href = post.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${post.pmid}/` : '';
        link.hidden = !href;
        if (href) link.href = href;

        renderRelated(post);
        syncBookmarkUI();

        document.querySelectorAll('.article-list-item').forEach((el) => {
            const active = el.dataset.id === post.id;
            el.classList.toggle('active', active);
            if (active) el.setAttribute('aria-current', 'true');
            else el.removeAttribute('aria-current');
        });

        container.innerHTML = createSkeletonUI(3, 'card');
        $('toc-container').hidden = true;
        syncReaderRail();
        window.scrollTo(0, 0);
    };

    let shellReady = null;
    const reduced = REDUCED_MOTION.matches;
    if (direction && document.startViewTransition && !reduced) {
        view.style.viewTransitionName = 'article-stage';
        const transition = document.startViewTransition({
            update: paintArticleShell,
            types: [direction],
        });
        shellReady = transition.updateCallbackDone.catch(() => {});
        transition.finished.finally(() => {
            view.style.viewTransitionName = '';
            if (state.currentId === post.id) view.focus({ preventScroll: true });
        });
    } else {
        paintArticleShell();
    }

    if (pushHistory) history.pushState({ id: post.id }, '', buildURL(post.id));
    updateNavButtons();
    updateReadingProgress();
    if (MOBILE.matches) closeSidebar();

    try {
        const chunk = await loadChunk(post.chunk);
        if (shellReady) await shellReady;
        if (state.currentId !== post.id) return; // the reader moved on while this loaded
        const record = chunk.get(post.id);
        if (!record) throw new Error('Record missing from its chunk');
        if (record.authors) post.authors = record.authors;
        if (record.doi) post.doi = record.doi;
        if (record.journal && !post.journal) post.journal = record.journal;
        if (record.year && !post.year) post.year = record.year;
        const updatedJournalText = [post.journal, post.year ? `(${post.year})` : ''].filter(Boolean).join(' ');
        if (updatedJournalText) {
            $('post-journal').textContent = updatedJournalText;
            $('post-journal').hidden = false;
        }
        const summary = record.property_comment || '';
        container.innerHTML = renderSummary(summary);
        const minutes = Math.max(1, Math.ceil(summary.length / 1000));
        $('reading-time-val').textContent = `${minutes} min read`;
        $('reading-time').hidden = false;
        generateToC();
        updateReadingProgress();
    } catch (error) {
        if (shellReady) await shellReady;
        if (state.currentId !== post.id) return;
        console.error('[Reader] Could not load paper:', error);
        container.innerHTML = createErrorUI(
            'This summary could not be loaded. Check your connection, or open the paper on PubMed.',
            () => loadArticle(post, false, { keepNotice: true })
        );
    }
}

let tocObserver = null;
const supportsScrollTargetGroup = Boolean(window.CSS?.supports?.('scroll-target-group: auto'));

function syncToCAriaCurrent() {
    const links = document.querySelectorAll('#toc-list .toc-link');
    if (!links.length) return;
    const current = document.querySelector('#toc-list .toc-link:target-current');
    links.forEach((link) => {
        link.setAttribute('aria-current', link === current ? 'true' : 'false');
    });
}

function syncReaderRail() {
    const rail = $('reader-rail');
    if (!rail) return;
    const articleHidden = $('article-view').hidden;
    const tocHidden = $('toc-container').hidden;
    const relHidden = $('related-papers').hidden;
    rail.hidden = articleHidden || (tocHidden && relHidden);
}

function clearArticle() {
    state.currentId = null;
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    document.title = 'Medical Research Blog | NTWKKM';
    $('empty-state').hidden = false;
    $('article-view').hidden = true;
    $('toc-container').hidden = true;
    $('related-papers').hidden = true;
    const footer = $('related-footer');
    if (footer) { footer.hidden = true; footer.innerHTML = ''; }
    syncReaderRail();
    updateNavButtons();
    updateReadingProgress();
}

function generateToC() {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    const toc = $('toc-container');
    const headers = document.querySelectorAll('#formatted-summary-container .sec-header');
    if (headers.length < 2) { toc.hidden = true; syncReaderRail(); return; }
    headers.forEach((h) => { h.setAttribute('tabindex', '-1'); });
    $('toc-list').innerHTML = Array.from(headers)
        .map(h => `<a class="toc-link" href="#${h.id}">${escapeHTML(h.textContent)}</a>`).join('');
    toc.hidden = false;
    syncReaderRail();

    const links = Array.from(document.querySelectorAll('#toc-list .toc-link'));
    if (supportsScrollTargetGroup) {
        syncToCAriaCurrent();
    } else if ('IntersectionObserver' in window) {
        const setActive = (id) => {
            links.forEach((link) => {
                const isActive = link.getAttribute('href') === `#${id}`;
                link.classList.toggle('target-current', isActive);
                link.setAttribute('aria-current', String(isActive));
            });
        };
        const TOC_OFFSET_PX = 140;
        const orderedHeaders = Array.from(headers);
        const above = new Set();
        const syncActiveFromObserver = (entries) => {
            for (const entry of entries) {
                const rootTop = entry.rootBounds ? entry.rootBounds.top : TOC_OFFSET_PX;
                const isAbove = entry.intersectionRatio < 1 && entry.boundingClientRect.top < rootTop;
                if (isAbove) above.add(entry.target);
                else above.delete(entry.target);
            }
            let active = orderedHeaders[0];
            for (const header of orderedHeaders) {
                if (above.has(header)) active = header;
            }
            setActive(active.id);
        };
        setActive(orderedHeaders[0].id);
        tocObserver = new IntersectionObserver(
            syncActiveFromObserver,
            { rootMargin: `-${TOC_OFFSET_PX}px 0px 0px 0px`, threshold: [0, 1] }
        );
        orderedHeaders.forEach((h) => tocObserver.observe(h));
    }
}

/** Papers that share the most tags and specialties with the open one. */
function renderRelated(current) {
    const top = selectRelatedPapers(current, state.posts, 5);

    $('related-papers').hidden = top.length === 0;
    $('related-grid').innerHTML = top.map(({ post }) => {
        const kindLabel = post.design !== -1 && state.designs[post.design]
            ? state.designs[post.design].label
            : (post.spec && post.spec.length > 0 && state.specialties[post.spec[0]] ? state.specialties[post.spec[0]].label : '');
        const kindHTML = kindLabel ? `<span class="related-kind">${escapeHTML(kindLabel)}</span>` : '';
        return `
        <button type="button" class="related-card" data-id="${escapeHTML(post.id)}">
            <span class="related-title">${escapeHTML(post.title)}</span>
            <span class="related-meta">${kindHTML}<span class="related-date mono">${escapeHTML(post.date)}</span></span>
        </button>`;
    }).join('');

    const footer = $('related-footer');
    if (footer) {
        const primarySpec = current.spec && current.spec.length > 0 ? current.spec[0] : -1;
        const specEntry = primarySpec !== -1 ? state.specialties[primarySpec] : null;
        if (top.length > 0 && specEntry) {
            footer.hidden = false;
            footer.innerHTML = `<button type="button" class="related-more-btn" data-related-spec="${primarySpec}"><span>More in ${escapeHTML(specEntry.label)}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg></button>`;
        } else {
            footer.hidden = true;
            footer.innerHTML = '';
        }
    }

    syncReaderRail();
}

async function navigateArticle(direction) {
    let at = state.filtered.findIndex(p => p.id === state.currentId);
    if (direction > 0 && at === state.filtered.length - 1 && !state.archiveLoaded && state.hasArchive) {
        await ensureArchiveIndex();
        at = state.filtered.findIndex(p => p.id === state.currentId);
    }
    const next = state.filtered[at + direction];
    if (at === -1 || !next) return;
    const page = Math.floor((at + direction) / PAGE_SIZE) + 1;
    if (page !== state.page) { state.page = page; renderList(); }
    loadArticle(next, true, { direction: direction > 0 ? 'forward' : 'backward' });
}

function updateNavButtons() {
    const at = state.filtered.findIndex(p => p.id === state.currentId);
    const totalAvail = (!isFiltering() && !state.archiveLoaded)
        ? Math.max(state.filtered.length, state.totalCount)
        : state.filtered.length;
    const atStart = at <= 0;
    const atEnd = at === -1 || at >= totalAvail - 1;
    ['nav-prev-article', 'mob-nav-prev'].forEach((id) => { $(id).disabled = atStart; });
    ['nav-next-article', 'mob-nav-next'].forEach((id) => { $(id).disabled = atEnd; });
    ['citation-btn', 'mob-nav-cite', 'share-btn', 'mob-nav-share'].forEach((id) => { $(id).disabled = !state.currentId; });
}

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const supportsNativeScrollProgress = Boolean(
    window.CSS?.supports?.('animation-timeline', 'scroll()')
);
const usesNativeScrollProgress = () => supportsNativeScrollProgress && !REDUCED_MOTION.matches;

function updateReadingProgress() {
    const container = document.querySelector('.reading-progress');
    if (container) container.classList.toggle('is-active', Boolean(state.currentId));
    const bar = document.querySelector('.reading-progress-bar');
    if (!bar) return;
    if (usesNativeScrollProgress()) {
        bar.style.transform = '';
        return;
    }
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = state.currentId && scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
    bar.style.transform = `scaleX(${progress})`;
}

// ---------------------------------------------------------------------------
// Citation (with top-layer exit fallback for browsers without overlay/discrete)
// ---------------------------------------------------------------------------

let supportsDisplayTransition;
function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((r) => setTimeout(r, 2000)),
            ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
    }
    dialog.close();
}

let citationFormat = 'vancouver';

function renderCitation() {
    const post = state.byId.get(state.currentId);
    if (post) $('citation-text').value = generateCitation(post, citationFormat);
    document.querySelectorAll('.citation-format-tab').forEach((tab) => {
        tab.setAttribute('aria-pressed', String(tab.dataset.format === citationFormat));
    });
}

async function openCitationModal() {
    if (!state.currentId) return;
    const post = state.byId.get(state.currentId);
    if (post && !post.authors && !post.doi) {
        try {
            const chunk = await loadChunk(post.chunk);
            const record = chunk.get(post.id);
            if (record) {
                if (record.authors) post.authors = record.authors;
                if (record.doi) post.doi = record.doi;
                if (record.journal && !post.journal) post.journal = record.journal;
                if (record.year && !post.year) post.year = record.year;
            }
        } catch (e) {}
    }
    renderCitation();
    $('citation-copy-btn').textContent = 'Copy citation';
    const dialog = $('citation-dialog');
    dialog.removeAttribute('data-closing');
    dialog.showModal();
}

async function copyCitation() {
    const btn = $('citation-copy-btn');
    try {
        await navigator.clipboard.writeText($('citation-text').value);
        btn.textContent = 'Copied';
        triggerHaptic('success');
        announceToScreenReader('Citation copied to clipboard');
    } catch (error) {
        // Clipboard access can be refused; select the text so Ctrl/Cmd+C works.
        $('citation-text').select();
        btn.textContent = 'Press Ctrl+C to copy';
    }
    setTimeout(() => { btn.textContent = 'Copy citation'; }, 2000);
}

/**
 * Share the open paper. Phones get the system share sheet (LINE, Messages,
 * mail); browsers without the Web Share API get the link on the clipboard.
 * The link carries only ?id=, never the reader's own search or filters.
 */
async function sharePaper(btn) {
    const post = state.byId.get(state.currentId);
    if (!post) return;
    const url = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(post.id)}`;
    if (navigator.share) {
        try {
            await navigator.share({ title: post.title, text: post.title, url });
            triggerHaptic('success');
            return;
        } catch (error) {
            // AbortError: the reader closed the share sheet. Nothing to report.
            if (error.name === 'AbortError') return;
            // Any other failure (NotAllowedError, DataError ...) falls through
            // to the clipboard so the reader still gets the link.
            console.warn('[Share] Share sheet failed.', error);
        }
    }
    try {
        await navigator.clipboard.writeText(`${post.title}\n${url}`);
        triggerHaptic('success');
        announceToScreenReader('Link copied to clipboard');
        // Confirm on the button that was pressed: the toolbar one is hidden on phones.
        flashLabel(btn || $('share-btn'), 'Link copied');
    } catch (error) {
        window.prompt('Copy this link', url);
    }
}

// Per label node: its real text and the pending restore timer. A second
// press during the 2 s window must not save "Link copied" as the original.
const flashState = new WeakMap();

/**
 * Swap a button's text label for a moment, keeping its icon. The label is a
 * direct text node (#share-btn) or a span.mob-text (#mob-nav-share). Repeated
 * presses restart the timer; the label returns after the latest one ends.
 */
function flashLabel(btn, text) {
    const label = btn.querySelector('.mob-text')
        || Array.from(btn.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (!label) return;
    const entry = flashState.get(label) || { original: label.textContent, timer: 0 };
    clearTimeout(entry.timer);
    label.textContent = text;
    entry.timer = setTimeout(() => {
        label.textContent = entry.original;
        flashState.delete(label);
    }, 2000);
    flashState.set(label, entry);
}

// ---------------------------------------------------------------------------
// Sidebar (docked on desktop, drawer on small screens)
// ---------------------------------------------------------------------------
function syncSidebar() {
    const app = $('app-container');
    const visible = MOBILE.matches
        ? app.classList.contains('sidebar-open')
        : !app.classList.contains('sidebar-hidden') && !app.classList.contains('focus-mode');
    $('sidebar').inert = !visible;
    // An open drawer is modal: nothing behind its backdrop may take focus.
    const modal = MOBILE.matches && visible;
    document.querySelector('.main-content').inert = modal;
    $('mobile-bottom-nav').inert = modal;
    $('sidebar-open-btn').setAttribute('aria-expanded', String(visible));
    $('mob-nav-menu').setAttribute('aria-expanded', String(visible));
}

let sidebarOpener = null;

function openSidebar() {
    const app = $('app-container');
    if (state.focusMode) {
        state.focusMode = false;
        app.classList.remove('focus-mode');
        $('focus-mode-btn')?.setAttribute('aria-pressed', 'false');
    }
    if (MOBILE.matches && !app.classList.contains('sidebar-open')) sidebarOpener = document.activeElement;
    app.classList.remove('sidebar-hidden');
    app.classList.add('sidebar-open');
    syncSidebar();
    if (MOBILE.matches) $('sidebar-close-btn').focus();
}

function closeSidebar() {
    const app = $('app-container');
    const hadFocus = $('sidebar').contains(document.activeElement);
    app.classList.add('sidebar-hidden');
    app.classList.remove('sidebar-open');
    syncSidebar();
    // Focus inside a closing sidebar would be lost; hand it to what opened the
    // drawer, or on desktop to the button that brings the list back.
    if (!hadFocus) return;
    if (!MOBILE.matches) $('sidebar-open-btn').focus();
    else if (sidebarOpener && sidebarOpener.isConnected && sidebarOpener !== document.body) sidebarOpener.focus();
    else $('mob-nav-menu').focus();
}

// ---------------------------------------------------------------------------
// URL state: ?id= &q= &cat= &design=   (legacy ?tag= becomes a search)
// ---------------------------------------------------------------------------
function buildURL(id = state.currentId) {
    const params = new URLSearchParams();
    if (id) params.set('id', id);
    if (state.query) params.set('q', state.query);
    if (state.specs.size) params.set('cat', Array.from(state.specs, i => state.specialties[i].id).join(','));
    if (state.design !== -1) params.set('design', state.designs[state.design].id);
    const qs = params.toString();
    return `${window.location.pathname}${qs ? `?${qs}` : ''}`;
}

function readURL() {
    const params = new URLSearchParams(window.location.search);
    state.query = (params.get('q') || params.get('tag') || '').replace(/,/g, ' ').trim();
    state.specs = new Set(
        (params.get('cat') || '').split(',')
            .map(id => state.specialties.findIndex(s => s.id === id))
            .filter(i => i !== -1)
    );
    state.design = state.designs.findIndex(d => d.id === params.get('design'));
    $('search-input').value = state.query;
    if (state.query) ensureFullText();
    return params;
}

async function route() {
    const params = readURL();
    const wantedId = params.get('id');
    const wantedPmid = params.get('pmid');
    let wanted = (wantedId && state.byId.get(wantedId))
        || (wantedPmid && state.posts.find(p => p.pmid === wantedPmid));

    // Resolve archived deep links or active URL filters against the full index before painting
    if (!state.archiveLoaded && state.hasArchive && ((!wanted && (wantedId || wantedPmid)) || isFiltering())) {
        await ensureArchiveIndex();
        wanted = (wantedId && state.byId.get(wantedId))
            || (wantedPmid && state.posts.find(p => p.pmid === wantedPmid));
    }

    applyFilters();
    const post = wanted || state.filtered[0];
    if (!post) { clearArticle(); return; }
    // Bring the list to the page that holds the open paper.
    const at = state.filtered.indexOf(post);
    if (at !== -1) { state.page = Math.floor(at / PAGE_SIZE) + 1; }
    loadArticle(post, false);
    // After loadArticle, which clears the notice: a link that named a paper
    // we do not hold must say so rather than pass off the default as that paper.
    if (!wanted && (wantedId || wantedPmid)) setRouteNotice({ pmid: wantedPmid || '' });
    renderList();
}

function onFiltersChanged() {
    if (isFiltering() && !state.archiveLoaded) ensureArchiveIndex();
    applyFilters();
    history.replaceState(history.state, '', buildURL());
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
function setupEventListeners() {
    const search = $('search-input');
    // Full text (every chunk, several megabytes) loads on the first typed
    // character, not on focus: pressing "/" alone must not start that download.
    search.addEventListener('input', debounce(() => {
        state.query = search.value.trim();
        if (state.query) ensureFullText();
        onFiltersChanged();
    }, 200));

    $('prev-btn').addEventListener('click', () => changePage(-1));
    $('next-btn').addEventListener('click', () => changePage(1));

    $('sidebar-close-btn').addEventListener('click', closeSidebar);
    $('sidebar-open-btn').addEventListener('click', openSidebar);
    $('sidebar-overlay').addEventListener('click', closeSidebar);
    MOBILE.addEventListener('change', () => {
        $('app-container').classList.remove('sidebar-open', 'sidebar-hidden');
        syncSidebar();
    });

    $('filters-toggle').addEventListener('click', () => {
        const panel = $('filters-panel');
        const toggle = $('filters-toggle');
        const expanding = panel.hidden || panel.classList.contains('is-collapsed');
        toggle.setAttribute('aria-expanded', String(expanding));

        if (expanding) {
            panel.hidden = false;
            panel.classList.add('is-collapsed');
            // Force style flush so the block-size: 0 -> auto transition starts cleanly.
            panel.getBoundingClientRect();
            panel.classList.remove('is-collapsed');
        } else {
            panel.classList.add('is-collapsed');
            const transitions = panel.getAnimations().filter((a) => a instanceof CSSTransition);
            if (transitions.length === 0) {
                panel.hidden = true;
            } else {
                Promise.allSettled(transitions.map((t) => t.finished)).then(() => {
                    if (panel.classList.contains('is-collapsed')) panel.hidden = true;
                });
            }
        }
    });

    const resetAll = () => {
        state.query = '';
        search.value = '';
        state.savedOnly = false;
        state.specs.clear();
        state.design = -1;
        syncBookmarkUI();
        onFiltersChanged();
    };
    $('clear-filters').addEventListener('click', () => {
        state.specs.clear();
        state.design = -1;
        onFiltersChanged();
    });

    // One delegated listener serves the list, the chips and the related cards.
    document.addEventListener('click', (e) => {
        const item = e.target.closest('.article-list-item, .related-card');
        if (item) {
            const post = state.byId.get(item.dataset.id);
            if (post) loadArticle(post);
            return;
        }
        const moreSpec = e.target.closest('[data-related-spec]');
        if (moreSpec) {
            state.specs = new Set([Number(moreSpec.dataset.relatedSpec)]);
            state.design = -1;
            state.query = '';
            search.value = '';
            onFiltersChanged();
            if (MOBILE.matches || $('app-container').classList.contains('sidebar-hidden')) openSidebar();
            return;
        }
        const spec = e.target.closest('[data-spec]');
        if (spec) {
            const i = Number(spec.dataset.spec);
            // In the article a chip means "show me this specialty"; in the panel it toggles.
            if (spec.classList.contains('tag-badge')) { state.specs = new Set([i]); if (MOBILE.matches) openSidebar(); }
            else if (state.specs.has(i)) state.specs.delete(i);
            else state.specs.add(i);
            onFiltersChanged();
            return;
        }
        const design = e.target.closest('.filter-tag[data-design]');
        if (design) {
            const i = Number(design.dataset.design);
            state.design = state.design === i ? -1 : i;
            onFiltersChanged();
            return;
        }
        const tag = e.target.closest('.tag-link');
        if (tag) {
            state.query = tag.dataset.tag;
            search.value = state.query;
            ensureFullText();
            onFiltersChanged();
            if (MOBILE.matches) openSidebar();
            return;
        }
        if (e.target.closest('#reset-search')) resetAll();
    });

    $('nav-prev-article').addEventListener('click', () => navigateArticle(-1));
    $('nav-next-article').addEventListener('click', () => navigateArticle(1));
    $('citation-btn').addEventListener('click', openCitationModal);
    $('share-btn').addEventListener('click', e => sharePaper(e.currentTarget));
    $('bookmark-btn')?.addEventListener('click', toggleBookmark);
    $('focus-mode-btn')?.addEventListener('click', () => toggleFocusMode());
    $('random-paper-btn')?.addEventListener('click', openRandomPaper);
    $('saved-filter-btn')?.addEventListener('click', () => {
        state.savedOnly = !state.savedOnly;
        syncBookmarkUI();
        if (state.savedOnly && !state.archiveLoaded) ensureArchiveIndex();
        applyFilters();
        triggerHaptic('light');
    });
    syncBookmarkUI();

    $('mob-nav-menu').addEventListener('click', () => { openSidebar(); triggerHaptic('light'); });
    $('mob-nav-prev').addEventListener('click', () => { navigateArticle(-1); triggerHaptic('light'); });
    $('mob-nav-next').addEventListener('click', () => { navigateArticle(1); triggerHaptic('light'); });
    $('mob-nav-cite').addEventListener('click', () => { openCitationModal(); triggerHaptic('light'); });
    $('mob-nav-share').addEventListener('click', e => sharePaper(e.currentTarget));

    const citationDialog = $('citation-dialog');
    $('citation-close-btn').addEventListener('click', () => closeTopLayer(citationDialog));
    citationDialog.addEventListener('cancel', (e) => {
        e.preventDefault();
        closeTopLayer(citationDialog);
    });
    citationDialog.addEventListener('click', (e) => {
        if (e.target === citationDialog) closeTopLayer(citationDialog);
    });

    const shortcutsDialog = $('shortcuts-dialog');
    const openShortcutsDialog = () => {
        if (!shortcutsDialog || shortcutsDialog.open) return;
        shortcutsDialog.removeAttribute('data-closing');
        shortcutsDialog.showModal();
    };
    $('shortcuts-btn')?.addEventListener('click', openShortcutsDialog);
    $('shortcuts-close-btn')?.addEventListener('click', () => closeTopLayer(shortcutsDialog));
    shortcutsDialog?.addEventListener('cancel', (e) => {
        e.preventDefault();
        closeTopLayer(shortcutsDialog);
    });
    shortcutsDialog?.addEventListener('click', (e) => {
        if (e.target === shortcutsDialog) closeTopLayer(shortcutsDialog);
    });

    if (supportsScrollTargetGroup) {
        document.addEventListener('scrollend', syncToCAriaCurrent);
    }

    $('citation-copy-btn').addEventListener('click', copyCitation);
    document.querySelectorAll('.citation-format-tab').forEach((tab) => {
        tab.addEventListener('click', () => { citationFormat = tab.dataset.format; renderCitation(); });
    });

    // Reader font size, remembered between visits
    let scale = 1;
    const applyScale = (value) => {
        scale = Math.min(Math.max(value, 0.85), 1.5);
        $('article-view').style.setProperty('--reader-scale', scale.toFixed(2));
        $('font-decrease').disabled = scale <= 0.85;
        $('font-increase').disabled = scale >= 1.5;
        try { localStorage.setItem('reader_font_size', scale.toFixed(2)); } catch (e) { /* private mode */ }
    };
    try {
        const saved = parseFloat(localStorage.getItem('reader_font_size'));
        if (!Number.isNaN(saved)) applyScale(saved);
    } catch (e) { /* private mode */ }
    $('font-decrease').addEventListener('click', () => applyScale(scale - 0.1));
    $('font-increase').addEventListener('click', () => applyScale(scale + 0.1));

    const onResizeProgress = debounce(updateReadingProgress, 100);
    let scrollFallbackAttached = false;
    const syncScrollProgressFallback = () => {
        const needsFallback = !usesNativeScrollProgress();
        if (needsFallback && !scrollFallbackAttached) {
            window.addEventListener('scroll', updateReadingProgress, { passive: true });
            window.addEventListener('resize', onResizeProgress);
            scrollFallbackAttached = true;
        } else if (!needsFallback && scrollFallbackAttached) {
            window.removeEventListener('scroll', updateReadingProgress);
            window.removeEventListener('resize', onResizeProgress);
            scrollFallbackAttached = false;
        }
        updateReadingProgress();
    };
    syncScrollProgressFallback();
    REDUCED_MOTION.addEventListener('change', syncScrollProgressFallback);

    // Shortcuts: arrows move between papers, "/" focuses search, "?" opens help, Escape closes the drawer
    document.addEventListener('keydown', (e) => {
        if ($('citation-dialog').open || $('shortcuts-dialog')?.open) return;
        const el = document.activeElement;
        const typing = el && (/^(input|textarea|select)$/i.test(el.tagName) || el.isContentEditable);
        if (typing) {
            if (e.key === 'Escape') { el.blur(); if (MOBILE.matches) closeSidebar(); }
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        // Shift+Arrow extends a text selection; it must not change the paper.
        if (e.key === 'ArrowLeft' && !e.shiftKey) navigateArticle(-1);
        else if (e.key === 'ArrowRight' && !e.shiftKey) navigateArticle(1);
        else if (e.key.toLowerCase() === 'b') {
            e.preventDefault();
            toggleBookmark();
        } else if (e.key.toLowerCase() === 'f') {
            e.preventDefault();
            toggleFocusMode();
        } else if (e.key.toLowerCase() === 'r') {
            e.preventDefault();
            openRandomPaper();
        } else if (e.key === '?') {
            e.preventDefault();
            openShortcutsDialog();
        } else if (e.key === '/') {
            e.preventDefault();
            openSidebar();
            search.focus();
            search.select();
        } else if (e.key === 'Escape') {
            if (state.focusMode) toggleFocusMode(false);
            else if (MOBILE.matches) closeSidebar();
        }
    });

    if (window.NTWKKM && window.NTWKKM.registerCommands) {
        window.NTWKKM.registerCommands([
            {
                group: 'Reader',
                title: 'Toggle Focus reading mode',
                sub: 'Hide sidebar & center 68ch typography',
                meta: 'F',
                keywords: 'focus zen reading mode clean',
                run: () => toggleFocusMode()
            },
            {
                group: 'Reader',
                title: 'Bookmark / Save current paper',
                sub: 'Save to local offline reading list',
                meta: 'B',
                keywords: 'bookmark save reading list offline',
                run: toggleBookmark
            },
            {
                group: 'Reader',
                title: 'Toggle Saved papers filter',
                sub: 'Show only bookmarked papers',
                meta: 'SAVED',
                keywords: 'saved bookmarks filter',
                run: () => {
                    state.savedOnly = !state.savedOnly;
                    syncBookmarkUI();
                    if (state.savedOnly && !state.archiveLoaded) ensureArchiveIndex();
                    applyFilters();
                }
            },
            {
                group: 'Reader',
                title: 'Open a random paper',
                sub: 'Discover a random paper from the current list',
                meta: 'R',
                keywords: 'random surprise paper',
                run: openRandomPaper
            },
            {
                group: 'Reader',
                title: 'Cite current paper',
                sub: 'Vancouver, APA 7th, BibTeX, or Markdown',
                meta: 'CITE',
                keywords: 'cite citation bibtex apa vancouver',
                run: openCitationModal
            }
        ]);
    }

    window.addEventListener('popstate', route);
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
async function init() {
    syncSidebar();
    const loading = $('loading-indicator');
    loading.hidden = false;

    const index = await fetchWithFallback(INDEX_URL);
    loading.hidden = true;

    if (!index || !Array.isArray(index.posts) || index.posts.length === 0) {
        $('result-count').textContent = '';
        $('sidebar-list').innerHTML = `<li>${createErrorUI('The paper list could not be loaded. Check your connection and try again.', init)}</li>`;
        clearArticle();
        $('empty-state').querySelector('p').textContent = 'The paper list could not be loaded.';
        return;
    }
    // A retry that succeeds must not leave the failure text in the empty state.
    $('empty-state').querySelector('p').textContent = EMPTY_HINT;

    state.specialties = index.specialties || [];
    state.designs = index.designs || [];
    state.posts = index.posts.map(rowToPost);
    state.byId = new Map(state.posts.map(p => [p.id, p]));
    state.totalCount = Number(index.totalCount || index.count || state.posts.length);
    state.specialtyCounts = Array.isArray(index.specialtyCounts) ? index.specialtyCounts : null;
    state.designCounts = Array.isArray(index.designCounts) ? index.designCounts : null;
    state.hasArchive = Boolean(index.hasArchive);
    state.archiveLoaded = !state.hasArchive;

    renderFacets();
    await route();
    announceToScreenReader(`Loaded ${state.totalCount} papers`);
}

document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    init();
});

// A stale copy of the old all-in-one cache can be several megabytes; drop it.
try { localStorage.removeItem('research_blog_data_v2'); } catch (e) { /* private mode */ }

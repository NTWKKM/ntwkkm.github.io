// shared.js - utilities used by both pages (index.js, blog.js)

// ===========================================================================
// UTILITIES
// ===========================================================================

/**
 * Debounce a function call
 * @param {Function} fn
 * @param {number} delay - milliseconds
 */
function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

function escapeHTML(str) {
    if (str === undefined || str === null || str === '') return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;');
}

function sanitizeURL(url) {
    if (!url) return '#';
    try { return ['http:', 'https:'].includes(new URL(url).protocol) ? url : '#'; }
    catch { return '#'; }
}

const FETCH_TIMEOUT_MS = 8000;

/**
 * Fetch JSON with retries and exponential backoff. An attempt that gets no
 * response within FETCH_TIMEOUT_MS is abandoned, so a stalled connection ends
 * in the error state with its retry button instead of a skeleton that never resolves.
 * Requests revalidate with the server (`cache: 'no-cache'`), so fresh data
 * arrives without cache-busting query strings.
 * @param {string} url
 * @param {*} fallbackData - returned when every attempt fails
 * @param {number} maxRetries
 */
async function fetchWithFallback(url, fallbackData = null, maxRetries = 2) {
    for (let i = 0; i < maxRetries; i++) {
        // The limit covers the wait for a response to start. Once headers
        // arrive it is lifted, so a large file on a slow link is not cut off
        // and downloaded again from the beginning.
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        try {
            const response = await fetch(url, { cache: 'no-cache', signal: controller.signal });
            clearTimeout(timer);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            clearTimeout(timer);
            console.warn(`[Fetch] Attempt ${i + 1}/${maxRetries} failed for ${url}:`, error.message);
            if (i < maxRetries - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
            }
        }
    }
    return fallbackData;
}

// ===========================================================================
// LOADING AND ERROR STATES
// ===========================================================================

const retryCallbacks = new Map();
let retrySeq = 0;

/**
 * Error block with a retry button. The callback is held in a registry and
 * dispatched by one delegated listener, so no handler lives in the markup.
 * @param {string} message
 * @param {Function} retryCallback
 * @returns {string} HTML
 */
function createErrorUI(message, retryCallback) {
    const id = String(++retrySeq);
    retryCallbacks.set(id, retryCallback);
    return `
    <div class="error-state" role="alert">
      <svg class="error-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
      <h3 class="error-title">Loading failed</h3>
      <p class="error-message">${escapeHTML(message)}</p>
      <button type="button" class="btn retry-btn" data-retry="${id}">Try again</button>
    </div>`;
}

// No document under `node --test`, where only the pure utilities are used.
if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-retry]');
        if (!btn) return;
        const callback = retryCallbacks.get(btn.dataset.retry);
        retryCallbacks.delete(btn.dataset.retry);
        if (callback) callback();
    });
}

/**
 * Skeleton placeholder
 * @param {number} count
 * @param {'card'|'list'} type
 * @returns {string} HTML
 */
function createSkeletonUI(count = 3, type = 'card') {
    const item = type === 'list'
        ? '<div class="skeleton-list-item"><div class="skeleton-line w-70"></div><div class="skeleton-line w-40"></div></div>'
        : '<div class="skeleton-card"><div class="skeleton-line w-60"></div><div class="skeleton-line w-80"></div><div class="skeleton-line w-40"></div></div>';
    return `<div class="skeleton-container" aria-hidden="true">${item.repeat(count)}</div>`;
}

// ===========================================================================
// ACCESSIBILITY
// ===========================================================================

function initScreenReaderAnnouncer() {
    if (document.getElementById('sr-announcer')) return;
    const announcer = document.createElement('div');
    announcer.id = 'sr-announcer';
    announcer.setAttribute('role', 'status');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.className = 'sr-only';
    document.body.appendChild(announcer);
}

function announceToScreenReader(message, priority = 'polite') {
    const announcer = document.getElementById('sr-announcer');
    if (!announcer) return;
    announcer.setAttribute('aria-live', priority);
    announcer.textContent = message;
    setTimeout(() => { announcer.textContent = ''; }, 1000);
}

function triggerHaptic(type = 'light') {
    if (!('vibrate' in navigator)) return;
    const patterns = { light: 20, medium: 40, error: [40, 60, 40], success: [30, 40, 30] };
    try { navigator.vibrate(patterns[type] || 20); } catch (e) { /* blocked by permissions */ }
}

// ===========================================================================
// THEME
// ===========================================================================

function initSharedTheme() {
    const toggleBtn = document.getElementById('theme-toggle');
    const root = document.documentElement;
    if (!toggleBtn) return;

    const sunIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 000-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 000-1.41.996.996 0 00-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 000 1.41.996.996 0 001.41 0l1.06-1.06c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0l-1.06 1.06z"/></svg>';
    const moonIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.37 5.51A7.35 7.35 0 009.1 7.5c0 4.08 3.32 7.4 7.4 7.4.68 0 1.35-.09 1.99-.27A7.014 7.014 0 0112 19c-3.86 0-7-3.14-7-7 0-2.93 1.81-5.45 4.37-6.49zM12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>';

    const paint = (theme) => {
        root.setAttribute('data-theme', theme);
        toggleBtn.innerHTML = theme === 'dark' ? sunIcon : moonIcon;
        toggleBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        // Browser chrome follows the page canvas in both themes.
        const meta = document.querySelector('meta[name="theme-color"]');
        const canvas = getComputedStyle(root).getPropertyValue('--bg-body').trim();
        if (meta && canvas) meta.setAttribute('content', canvas);
    };

    // The inline head script has already set the attribute; keep the two in step.
    paint(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

    toggleBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        const save = () => {
            paint(next);
            try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
        };

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!document.startViewTransition || reduced) {
            save();
            return;
        }

        const rect = toggleBtn.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const r = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );
        root.style.setProperty('--theme-x', `${x}px`);
        root.style.setProperty('--theme-y', `${y}px`);
        root.style.setProperty('--theme-r', `${Math.ceil(r)}px`);
        root.setAttribute('data-theme-transition', '');

        const transition = document.startViewTransition(save);
        transition.finished.finally(() => {
            root.removeAttribute('data-theme-transition');
        });
    });
}

// ===========================================================================
// NETWORK STATUS AND SERVICE WORKER
// ===========================================================================

function initNetworkStatus() {
    const pill = document.createElement('div');
    pill.id = 'offline-pill';
    pill.className = 'offline-pill';
    pill.setAttribute('role', 'status');
    pill.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l22 22"></path><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path><path d="M10.71 5.05A16 16 0 0 1 22.58 9"></path><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>Offline. Showing saved copies.';
    document.body.appendChild(pill);

    const update = () => pill.classList.toggle('is-offline', !navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
}

/**
 * Register the service worker and offer a reload when a new version takes
 * over. The page never reloads by itself: a reader is not interrupted
 * mid-article, and the first controller a tab gains shows nothing.
 */
function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // False on a first visit; flips once this tab is claimed, so only a later
    // change (a new deploy taking over) offers the reload.
    let controlled = Boolean(navigator.serviceWorker.controller);

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((error) => {
            console.warn('[PWA] Service worker registration failed:', error);
        });
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!controlled) { controlled = true; return; }
        if (document.getElementById('pwa-update-bar')) return;
        const bar = document.createElement('div');
        bar.id = 'pwa-update-bar';
        bar.className = 'pwa-update-bar';
        bar.setAttribute('role', 'status');
        bar.innerHTML = '<span>A new version is ready.</span><button type="button" class="btn btn-primary pwa-update-btn" id="pwa-refresh-btn">Reload</button>';
        document.body.appendChild(bar);
        document.getElementById('pwa-refresh-btn').addEventListener('click', () => window.location.reload());
    });
}

// ===========================================================================
// NATIVE DIALOG LIGHT-DISMISS FALLBACK (Safari / pre-closedby)
// ===========================================================================

function bindDialogLightDismiss(dialog) {
    if (!dialog || ('closedBy' in HTMLDialogElement.prototype)) return;
    if (dialog.dataset.lightDismissBound) return;
    dialog.dataset.lightDismissBound = '1';
    const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e) && dialog.open) dialog.close();
        pressedOutside = false;
    });
}

function initDialogLightDismiss() {
    document.querySelectorAll('dialog[closedby="any"]').forEach(bindDialogLightDismiss);
}

// ===========================================================================
// 12-COLUMN SWISS ARCHITECTURAL GRID BLUEPRINT (G)
// ===========================================================================

const gridState = { el: null, hud: null, visible: false };

function updateGridHud() {
    if (!gridState.hud) return;
    const cols = window.innerWidth <= 768 ? 4 : 12;
    gridState.hud.textContent = `${window.innerWidth}×${window.innerHeight} · ${cols}-COL · SWISS GRID (G)`;
}

function toggleSwissGrid(force) {
    if (!gridState.el) {
        const overlay = document.createElement('div');
        overlay.className = 'swiss-grid-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        const cols = Array.from({ length: 12 }, (_, i) =>
            `<div class="swiss-grid-col" data-col="${String(i + 1).padStart(2, '0')}"></div>`
        ).join('');
        overlay.innerHTML = `<div class="swiss-grid-cols">${cols}</div><div class="swiss-grid-hud"></div>`;
        document.body.appendChild(overlay);
        gridState.el = overlay;
        gridState.hud = overlay.querySelector('.swiss-grid-hud');
        window.addEventListener('resize', debounce(updateGridHud, 120), { passive: true });
    }
    const next = typeof force === 'boolean' ? force : !gridState.visible;
    gridState.visible = next;
    updateGridHud();
    gridState.el.classList.toggle('is-visible', next);
    triggerHaptic('light');
    announceToScreenReader(next ? 'Swiss 12-column grid overlay enabled' : 'Swiss 12-column grid overlay hidden');
    return next;
}

// ===========================================================================
// UNIVERSAL COMMAND PALETTE (⌘K / Ctrl+K)
// ===========================================================================

const paletteState = {
    dialog: null,
    input: null,
    list: null,
    count: null,
    pageCommands: [],
    projectsLoaded: false,
    papersLoaded: false,
    loadingPromise: null,
    cachedProjects: [],
    cachedPapers: [],
    items: [],
    activeIndex: 0
};

function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function getBaseCommands() {
    const isBlog = /blog\.html$/i.test(window.location.pathname);
    const cmds = [
        {
            group: 'Actions',
            title: document.documentElement.getAttribute('data-theme') === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
            sub: 'Toggle OKLCH light / dark poster sheet',
            meta: 'THEME',
            keywords: 'theme dark light mode color',
            run: () => document.getElementById('theme-toggle')?.click()
        },
        {
            group: 'Actions',
            title: gridState.visible ? 'Hide 12-column Swiss grid' : 'Show 12-column Swiss grid',
            sub: 'Architectural layout blueprint overlay',
            meta: 'G',
            keywords: 'grid blueprint columns swiss layout art',
            run: () => toggleSwissGrid()
        },
        isBlog
            ? {
                group: 'Navigation',
                title: 'Go to NTWKKM homepage',
                sub: 'Overprint hero, latest papers & clinical tools',
                meta: 'HOME',
                keywords: 'home index portal',
                run: () => { window.location.href = './'; }
            }
            : {
                group: 'Navigation',
                title: 'Open Research Reader',
                sub: 'Full Thai-annotated PubMed archive',
                meta: 'BLOG',
                keywords: 'blog reader research thai summary',
                run: () => { window.location.href = 'blog.html'; }
            },
        {
            group: 'Navigation',
            title: 'Enter hello_world pixel world',
            sub: 'Interactive side-scrolling pixel art world',
            meta: 'WORLD',
            keywords: 'hello world pixel game gimmick',
            run: () => { window.open('https://ntwkkm.github.io/hello_world/', '_blank', 'noopener,noreferrer'); }
        },
        {
            group: 'Navigation',
            title: 'GitHub Profile',
            sub: 'github.com/NTWKKM',
            meta: 'EXT',
            keywords: 'github code repo',
            run: () => { window.open('https://github.com/NTWKKM', '_blank', 'noopener,noreferrer'); }
        }
    ];
    return [...paletteState.pageCommands, ...cmds];
}

async function ensurePaletteData() {
    if (paletteState.projectsLoaded && paletteState.papersLoaded) return;
    if (paletteState.loadingPromise) return paletteState.loadingPromise;
    paletteState.loadingPromise = (async () => {
        const [projects, papers] = await Promise.all([
            paletteState.projectsLoaded ? null : fetchWithFallback('./projects.json', null, 1),
            paletteState.papersLoaded ? null : fetchWithFallback('./papers.json', null, 1)
        ]);
        if (Array.isArray(projects)) {
            paletteState.cachedProjects = projects;
            paletteState.projectsLoaded = true;
        }
        if (Array.isArray(papers)) {
            paletteState.cachedPapers = papers.slice(0, 24);
            paletteState.papersLoaded = true;
        }
    })().finally(() => {
        paletteState.loadingPromise = null;
    });
    return paletteState.loadingPromise;
}

function buildPaletteItems(query) {
    const q = query.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    const matches = (haystack) => !terms.length || terms.every((t) => haystack.includes(t));

    const all = [
        ...getBaseCommands(),
        ...paletteState.cachedProjects.map((p) => ({
            group: 'Clinical Systems & Tools',
            title: p.title,
            sub: p.desc,
            meta: p.category || 'Tool',
            keywords: `${p.title} ${p.desc} ${p.category || ''}`,
            run: () => window.open(sanitizeURL(p.url), '_blank', 'noopener,noreferrer')
        })),
        ...paletteState.cachedPapers.map((p) => ({
            group: 'Latest Papers',
            title: String(p.title || '').replace(/\*\*/g, ''),
            sub: String(p.comment || '').replace(/\*\*/g, ''),
            meta: p.date || 'PubMed',
            keywords: `${p.title} ${p.comment} ${p.pmid || ''}`,
            run: () => window.open(sanitizeURL(p.link), '_blank', 'noopener,noreferrer')
        }))
    ];

    const filtered = all.filter((item) => {
        const hay = `${item.title} ${item.sub || ''} ${item.group} ${item.keywords || ''}`.toLowerCase();
        return matches(hay);
    });

    // Keep initial unfiltered list crisp and scannable
    return q ? filtered.slice(0, 30) : filtered.slice(0, 18);
}

function renderPalette() {
    if (!paletteState.list) return;
    const query = paletteState.input ? paletteState.input.value : '';
    const items = buildPaletteItems(query);
    paletteState.items = items;
    paletteState.activeIndex = 0;

    if (paletteState.count) {
        paletteState.count.textContent = `${items.length} result${items.length === 1 ? '' : 's'}`;
    }

    if (!items.length) {
        paletteState.list.innerHTML = '<div class="cmd-empty">No matching tools, papers, or actions.</div>';
        paletteState.input?.removeAttribute('aria-activedescendant');
        return;
    }

    let lastGroup = '';
    const html = [];
    items.forEach((item, idx) => {
        if (item.group !== lastGroup) {
            lastGroup = item.group;
            html.push(`<p class="cmd-group-label">${escapeHTML(item.group)}</p>`);
        }
        html.push(`
            <button type="button" class="cmd-item" id="cmd-opt-${idx}" role="option" data-cmd-idx="${idx}" aria-selected="${idx === 0 ? 'true' : 'false'}">
                <span class="cmd-item-main">
                    <span class="cmd-item-title">${escapeHTML(item.title)}</span>
                    ${item.sub ? `<span class="cmd-item-sub">${escapeHTML(item.sub)}</span>` : ''}
                </span>
                ${item.meta ? `<span class="cmd-item-meta">${escapeHTML(item.meta)}</span>` : ''}
            </button>
        `);
    });
    paletteState.list.innerHTML = html.join('');
    paletteState.input?.setAttribute('aria-activedescendant', 'cmd-opt-0');
}

function setPaletteActive(nextIdx) {
    const len = paletteState.items.length;
    if (!len || !paletteState.list) {
        paletteState.input?.removeAttribute('aria-activedescendant');
        return;
    }
    paletteState.activeIndex = (nextIdx + len) % len;
    const buttons = paletteState.list.querySelectorAll('.cmd-item');
    buttons.forEach((btn, i) => {
        const selected = i === paletteState.activeIndex;
        btn.setAttribute('aria-selected', selected ? 'true' : 'false');
        if (selected) btn.scrollIntoView({ block: 'nearest' });
    });
    paletteState.input?.setAttribute('aria-activedescendant', `cmd-opt-${paletteState.activeIndex}`);
}

function executePaletteItem(idx) {
    const item = paletteState.items[idx];
    if (!item) return;
    paletteState.dialog?.close();
    triggerHaptic('light');
    item.run();
}

async function openCommandPalette() {
    if (!paletteState.dialog) return;
    if (paletteState.dialog.open) {
        paletteState.dialog.close();
        return;
    }
    paletteState.input.value = '';
    renderPalette();
    paletteState.dialog.showModal();
    paletteState.input.focus();
    if (!paletteState.projectsLoaded || !paletteState.papersLoaded) {
        await ensurePaletteData();
        if (paletteState.dialog.open) renderPalette();
    }
}

function initCommandPalette() {
    if (document.getElementById('cmd-dialog')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'cmd-dialog';
    dialog.className = 'cmd-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-label', 'Command palette');
    dialog.innerHTML = `
        <div class="cmd-head">
            <span class="cmd-head-mark" aria-hidden="true"></span>
            <input type="search" class="cmd-input" id="cmd-input" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="cmd-list" placeholder="Search tools, papers, or actions…" autocomplete="off" spellcheck="false" aria-label="Search commands, tools, and papers">
            <button type="button" class="cmd-esc" id="cmd-close-btn" aria-label="Close command palette">ESC</button>
        </div>
        <div class="cmd-list" id="cmd-list" role="listbox" aria-label="Command results"></div>
        <div class="cmd-footer">
            <span class="cmd-footer-keys"><span>↑↓ navigate</span><span>↵ open</span></span>
            <span id="cmd-count"></span>
        </div>
    `;
    document.body.appendChild(dialog);
    bindDialogLightDismiss(dialog);

    paletteState.dialog = dialog;
    paletteState.input = dialog.querySelector('#cmd-input');
    paletteState.list = dialog.querySelector('#cmd-list');
    paletteState.count = dialog.querySelector('#cmd-count');

    dialog.querySelector('#cmd-close-btn').addEventListener('click', () => dialog.close());
    paletteState.input.addEventListener('input', renderPalette);
    paletteState.input.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setPaletteActive(paletteState.activeIndex + 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setPaletteActive(paletteState.activeIndex - 1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            executePaletteItem(paletteState.activeIndex);
        }
    });

    paletteState.list.addEventListener('click', (e) => {
        const btn = e.target.closest('.cmd-item');
        if (!btn) return;
        executePaletteItem(Number(btn.dataset.cmdIdx));
    });

    paletteState.list.addEventListener('pointermove', (e) => {
        const btn = e.target.closest('.cmd-item');
        if (!btn) return;
        const idx = Number(btn.dataset.cmdIdx);
        if (idx !== paletteState.activeIndex) setPaletteActive(idx);
    });

    document.querySelectorAll('[data-open-palette]').forEach((btn) => {
        btn.addEventListener('click', openCommandPalette);
    });

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openCommandPalette();
            return;
        }
        if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(document.activeElement)) {
            const openModal = document.querySelector('dialog[open]');
            if (!openModal) {
                e.preventDefault();
                toggleSwissGrid();
            }
        }
    });
}

if (typeof window !== 'undefined') {
    window.NTWKKM = {
        openPalette: openCommandPalette,
        toggleGrid: toggleSwissGrid,
        bindDialogLightDismiss,
        registerCommands(cmds) {
            if (Array.isArray(cmds)) paletteState.pageCommands.push(...cmds);
        }
    };
}

if (typeof document !== 'undefined') {
    initServiceWorker();

    document.addEventListener('DOMContentLoaded', () => {
        initScreenReaderAnnouncer();
        initSharedTheme();
        initNetworkStatus();
        initDialogLightDismiss();
        initCommandPalette();
    });
}

if (typeof module !== 'undefined' && module.exports) module.exports = { escapeHTML, sanitizeURL, debounce };

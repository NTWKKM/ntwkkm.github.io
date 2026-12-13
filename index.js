// index.js - homepage: the paper ledger and the tools index
'use strict';

const PAPERS_PER_PAGE = 6;
let carouselAbort = null;

// Icon keys used by projects.json ("icon" field). Add a key here, then use it there.
const ICONS = {
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1"></rect><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line>',
    stethoscope: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 12 0V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"></path><path d="M8 15v1a6 6 0 0 0 12 0v-4"></path><circle cx="20" cy="10" r="2"></circle>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"></path><path d="m8.5 8.5 7 7"></path>',
    ambulance: '<rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle><line x1="6" y1="8" x2="10" y2="8"></line><line x1="8" y1="6" x2="8" y2="10"></line>',
    clock: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
    lungs: '<path d="M12 3v9"></path><path d="M12 12c-1-3-3-5-5-5-3 0-4 5-4 9 0 2 1 4 3 4 3 0 6-2 6-5"></path><path d="M12 12c1-3 3-5 5-5 3 0 4 5 4 9 0 2-1 4-3 4-3 0-6-2-6-5"></path>',
    pulse: '<polyline points="2 12 6 12 9 4 13 20 16 12 22 12"></polyline>',
    chart: '<line x1="4" y1="20" x2="20" y2="20"></line><rect x="6" y="11" width="3" height="6"></rect><rect x="11" y="6" width="3" height="11"></rect><rect x="16" y="13" width="3" height="4"></rect>',
    calculator: '<rect x="4" y="2" width="16" height="20" rx="2"></rect><line x1="8" y1="6" x2="16" y2="6"></line><line x1="8" y1="11" x2="8.01" y2="11"></line><line x1="12" y1="11" x2="12.01" y2="11"></line><line x1="16" y1="11" x2="16.01" y2="11"></line><line x1="8" y1="15" x2="8.01" y2="15"></line><line x1="12" y1="15" x2="12.01" y2="15"></line><line x1="16" y1="15" x2="16.01" y2="15"></line><line x1="8" y1="19" x2="16" y2="19"></line>',
    vault: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path>',
    flask: '<path d="M9 2h6"></path><path d="M10 2v7.3L4.6 18a2 2 0 0 0 1.7 3h11.4a2 2 0 0 0 1.7-3L14 9.3V2"></path><path d="M7.5 15h9"></path>',
    cup: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line>',
    gamepad: '<line x1="6" y1="11" x2="10" y2="11"></line><line x1="8" y1="9" x2="8" y2="13"></line><line x1="15" y1="12" x2="15.01" y2="12"></line><line x1="18" y1="10" x2="18.01" y2="10"></line><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"></path>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
};

const svg = (inner, size = 20) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const EXTERNAL_ICON = svg('<path d="M7 17L17 7M17 7H7M17 7V17"/>', 14);

// AI summaries sometimes carry markdown bold markers; the ledger shows plain text.
const stripMarkdown = str => String(str || '').replace(/\*\*/g, '').trim();

// The paper grid holds one screen, so a long title or Thai note is shown
// shortened at a word boundary to what its cell holds (index.css: three
// across from 60rem, two from 40rem; two lines on short screens). The full
// text is never lost: it stays in data-full (and the title on the link's
// title and aria-label), and the shortening is worked out again on every
// resize, so a phone-width window shows everything. Shortening in script,
// not only line-clamp, keeps no hidden clamped line lying under the next
// text; CSS line-clamp stays as the guard between resizes.
function textBudget(container, charWidth) {
    const width = container.clientWidth || window.innerWidth;
    const vw = window.innerWidth;
    if (vw <= 640) return Infinity; // phones show the whole title
    const columns = vw > 960 ? 3 : 2;
    const gap = vw > 960 ? 32 : 24;
    const cell = (width - gap * (columns - 1)) / columns;
    const short = vw > 960 ? window.innerHeight <= 820 : window.innerHeight <= 1100;
    const lines = short ? 2 : 3;
    // charWidth: about 10.5px a character for a title at 19px in the
    // display cut, about 8px for a Thai note at 14px; less a margin for
    // words that wrap early and the external-link icon.
    return Math.max(40, Math.floor((cell / charWidth) * lines * 0.85) - 3);
}

const shorten = (str, max) => {
    if (!Number.isFinite(max) || str.length <= max) return str;
    const cut = str.slice(0, max);
    const space = cut.lastIndexOf(' ');
    return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, '')}…`;
};

// ---------------------------------------------------------------------------
// Latest papers: horizontal paged ledger with scroll-snap and dot marks
// ---------------------------------------------------------------------------
function setupPaperCarousel(track, pager, dotsContainer, statusEl, totalPages) {
    if (carouselAbort) carouselAbort.abort();
    carouselAbort = new AbortController();
    const { signal } = carouselAbort;

    const slides = Array.from(track.querySelectorAll('.paper-slide'));
    const dots = Array.from(dotsContainer.querySelectorAll('.paper-dot'));
    const prevBtn = pager.querySelector('[data-direction="previous"]');
    const nextBtn = pager.querySelector('[data-direction="next"]');

    let currentIndex = 0;
    let settledIndex = 0;
    let pendingTarget = null;
    let suppressAbortUntil = 0;
    let rafId = 0;
    let settleTimer = 0;
    let suppressClick = false;

    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const countEl = pager.querySelector('.paper-count');

    // Only the page in view takes focus, so Tab does not walk every paper of
    // every off-screen page on its way to the tools below.
    const markSlides = (active) => {
        slides.forEach((slide, idx) => { slide.inert = idx !== active; });
    };

    const updateDots = (active) => {
        if (countEl) countEl.textContent = `${active + 1} / ${totalPages}`;
        if (active === currentIndex && dots[active]?.getAttribute('aria-current') === 'true') return;
        currentIndex = active;
        dots.forEach((dot, idx) => {
            dot.setAttribute('aria-current', idx === active ? 'true' : 'false');
        });
    };

    const nearestSlideIndex = () => {
        const left = track.scrollLeft;
        let best = 0;
        let bestDist = Infinity;
        for (let i = 0; i < slides.length; i += 1) {
            const dist = Math.abs(slides[i].offsetLeft - left);
            if (dist < bestDist) {
                bestDist = dist;
                best = i;
            }
        }
        return best;
    };

    const onSettle = () => {
        clearTimeout(settleTimer);
        if (
            pendingTarget !== null
            && performance.now() < suppressAbortUntil
            && Math.abs(slides[pendingTarget].offsetLeft - track.scrollLeft) > 8
        ) {
            return;
        }
        pendingTarget = null;
        suppressAbortUntil = 0;
        const settled = nearestSlideIndex();
        updateDots(settled);
        markSlides(settled);
        if (settled !== settledIndex) {
            settledIndex = settled;
            if (statusEl) statusEl.textContent = `Page ${settled + 1} of ${totalPages}`;
        }
    };

    const goTo = (index) => {
        const target = ((index % totalPages) + totalPages) % totalPages;
        const destLeft = slides[target].offsetLeft;
        const alreadyAtTarget = Math.abs(destLeft - track.scrollLeft) < 1;
        const reduced = prefersReducedMotion() || alreadyAtTarget;
        pendingTarget = target;
        suppressAbortUntil = reduced ? 0 : performance.now() + 80;
        updateDots(target);
        if (!alreadyAtTarget) {
            track.scrollTo({
                left: destLeft,
                behavior: reduced ? 'auto' : 'smooth',
            });
        }
        if (reduced) onSettle();
    };

    dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => goTo(idx), { signal });
    });

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            const base = pendingTarget !== null ? pendingTarget : currentIndex;
            goTo(base - 1);
        }, { signal });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const base = pendingTarget !== null ? pendingTarget : currentIndex;
            goTo(base + 1);
        }, { signal });
    }

    track.addEventListener('keydown', (e) => {
        if (e.target !== track) return;
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goTo((pendingTarget !== null ? pendingTarget : currentIndex) - 1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goTo((pendingTarget !== null ? pendingTarget : currentIndex) + 1);
        }
    }, { signal });

    const supportsScrollEnd = 'onscrollend' in window;
    const supportsScrollSnapChange = 'onscrollsnapchange' in HTMLElement.prototype;

    if (supportsScrollSnapChange) {
        track.addEventListener('scrollsnapchange', (e) => {
            const snapped = e.snapTargetInline;
            const idx = snapped ? slides.indexOf(snapped) : -1;
            if (idx === -1) return;
            clearTimeout(settleTimer);
            pendingTarget = null;
            suppressAbortUntil = 0;
            updateDots(idx);
            markSlides(idx);
            if (idx !== settledIndex) {
                settledIndex = idx;
                if (statusEl) statusEl.textContent = `Page ${idx + 1} of ${totalPages}`;
            }
        }, { signal });
    }

    track.addEventListener('scroll', () => {
        if (pendingTarget === null && !rafId) {
            rafId = requestAnimationFrame(() => {
                rafId = 0;
                if (pendingTarget === null) updateDots(nearestSlideIndex());
            });
        }
        if (!supportsScrollEnd && !supportsScrollSnapChange) {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(onSettle, 140);
        }
    }, { passive: true, signal });

    if (supportsScrollEnd) {
        track.addEventListener('scrollend', onSettle, { signal });
    }

    const clearPendingTarget = () => {
        pendingTarget = null;
        suppressAbortUntil = 0;
    };
    track.addEventListener('touchstart', clearPendingTarget, { passive: true, signal });
    track.addEventListener('wheel', clearPendingTarget, { passive: true, signal });

    // Threshold-gated mouse drag (> 5px) so clicking links or selecting text stays clean.
    let pointerDown = false;
    let dragging = false;
    let startX = 0;
    let startScroll = 0;

    track.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        pointerDown = true;
        dragging = false;
        suppressClick = false;
        startX = e.clientX;
        startScroll = track.scrollLeft;
    }, { signal });

    window.addEventListener('pointermove', (e) => {
        if (!pointerDown) return;
        const dx = e.clientX - startX;
        if (!dragging && Math.abs(dx) > 5) {
            dragging = true;
            suppressClick = true;
            pendingTarget = null;
            track.classList.add('is-dragging');
        }
        if (dragging) {
            track.scrollLeft = startScroll - dx;
        }
    }, { signal });

    const endDrag = () => {
        if (!pointerDown) return;
        pointerDown = false;
        if (dragging) {
            dragging = false;
            track.classList.remove('is-dragging');
            goTo(nearestSlideIndex());
        }
    };

    window.addEventListener('pointerup', endDrag, { signal });
    window.addEventListener('pointercancel', endDrag, { signal });

    track.addEventListener('click', (e) => {
        if (!suppressClick) return;
        suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
    }, { capture: true, signal });

    updateDots(0);
    markSlides(0);
}

// ---------------------------------------------------------------------------
// Latest research papers: paginated carousel + filter + spotlight modal
// ---------------------------------------------------------------------------
let allPapers = [];
let filteredPapers = [];
let heldSummaryPmids = new Set();
let activeCarouselController = null;

function animateCount(el, target, formatFn = (n) => String(n)) {
    if (!el || !Number.isFinite(target)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || target <= 0) {
        el.textContent = formatFn(target);
        return;
    }
    const duration = 680;
    const start = performance.now();
    const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = Math.round(target * eased);
        el.textContent = formatFn(value);
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = formatFn(target);
    };
    requestAnimationFrame(tick);
}

function renderPaperPages(papers) {
    const container = document.getElementById('paper-container');
    const pager = document.getElementById('papers-pager');
    const dotsContainer = document.getElementById('papers-dots');
    const statusEl = document.getElementById('papers-status');
    if (!container) return;

    filteredPapers = papers;

    if (!papers.length) {
        if (pager) pager.hidden = true;
        container.innerHTML = '<div class="papers-empty">No papers match that filter. Try clearing the search or toggling Thai summary.</div>';
        return;
    }

    const pages = [];
    for (let i = 0; i < papers.length; i += PAPERS_PER_PAGE) {
        pages.push(papers.slice(i, i + PAPERS_PER_PAGE));
    }

    container.innerHTML = pages.map((pagePapers, pageIndex) => {
        const items = pagePapers.map((paper) => {
            const fullAttr = escapeHTML(stripMarkdown(paper.title));
            const noteAttr = escapeHTML(stripMarkdown(paper.comment));
            const pmid = escapeHTML(paper.pmid);
            const hasSummary = /^\d+$/.test(String(paper.pmid || '')) && heldSummaryPmids.has(String(paper.pmid));
            const summaryLink = hasSummary
                ? `<a class="paper-summary-link" href="blog.html?pmid=${pmid}" aria-label="Read the Thai summary of ${fullAttr}">Read the Thai summary</a>`
                : '';
            return `
                <li class="paper-card" data-pmid="${pmid}">
                    <time class="paper-date mono">${escapeHTML(paper.date)}</time>
                    <div class="paper-body">
                        <a href="${escapeHTML(sanitizeURL(paper.link))}" class="paper-link" target="_blank" rel="noopener noreferrer" title="${fullAttr}" aria-label="${fullAttr} (PubMed, opens in a new tab)">
                            <span class="paper-title" data-full="${fullAttr}">${fullAttr}</span>${EXTERNAL_ICON}
                        </a>
                        <p class="paper-comment thai-text" lang="th" data-full="${noteAttr}">${noteAttr}</p>
                        <div class="paper-card-actions">
                            ${summaryLink}
                            <button type="button" class="paper-preview-btn" data-preview-pmid="${pmid}" aria-label="Quick preview of ${fullAttr}">Quick preview</button>
                        </div>
                    </div>
                </li>`;
        }).join('');
        return `
            <div class="paper-slide" role="group" aria-roledescription="slide" aria-label="Page ${pageIndex + 1} of ${pages.length}">
                <ul class="paper-list" role="list">${items}</ul>
            </div>`;
    }).join('');

    container.scrollLeft = 0;
    fitPaperText(container);

    if (pager && dotsContainer && pages.length > 1) {
        dotsContainer.innerHTML = pages.map((_, idx) => `
            <button type="button" class="paper-dot" aria-label="Page ${idx + 1} of ${pages.length}" aria-current="${idx === 0 ? 'true' : 'false'}"></button>
        `).join('');
        pager.hidden = false;
        setupPaperCarousel(container, pager, dotsContainer, statusEl, pages.length);
    } else if (pager) {
        pager.hidden = true;
    }
}

function applyPaperFilters() {
    const input = document.getElementById('papers-filter-input');
    const thaiBtn = document.getElementById('papers-thai-only');
    const metaEl = document.getElementById('papers-meta');
    const q = (input?.value || '').trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    const thaiOnly = thaiBtn?.getAttribute('aria-pressed') === 'true';

    const list = allPapers.filter((paper) => {
        if (thaiOnly && !heldSummaryPmids.has(String(paper.pmid || ''))) return false;
        if (!terms.length) return true;
        const hay = `${paper.title || ''} ${paper.comment || ''} ${paper.pmid || ''} ${paper.date || ''}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
    });

    renderPaperPages(list);

    if (metaEl && allPapers.length) {
        metaEl.textContent = (q || thaiOnly)
            ? `Showing ${list.length} of ${allPapers.length} papers`
            : `${allPapers.length} papers, latest ${allPapers[0].date}`;
    }
}

function openPaperSpotlight(paper) {
    const dialog = document.getElementById('paper-spotlight');
    if (!dialog || !paper) return;
    const title = stripMarkdown(paper.title);
    const comment = stripMarkdown(paper.comment);
    const pmid = String(paper.pmid || '');
    document.getElementById('spotlight-date').textContent = paper.date ? `Added ${paper.date}` : '';
    document.getElementById('spotlight-pmid').textContent = pmid ? `PMID ${pmid}` : '';
    document.getElementById('spotlight-title').textContent = title;
    document.getElementById('spotlight-comment').textContent = comment;

    const pubmedLink = document.getElementById('spotlight-pubmed-link');
    if (pubmedLink) pubmedLink.href = sanitizeURL(paper.link);

    const summaryLink = document.getElementById('spotlight-summary-link');
    if (summaryLink) {
        const hasSummary = /^\d+$/.test(pmid) && heldSummaryPmids.has(pmid);
        summaryLink.hidden = !hasSummary;
        if (hasSummary) summaryLink.href = `blog.html?pmid=${encodeURIComponent(pmid)}`;
    }

    const copyBtn = document.getElementById('spotlight-copy-pmid');
    if (copyBtn) {
        copyBtn.hidden = !pmid;
        copyBtn.dataset.pmid = pmid;
        copyBtn.textContent = 'Copy PMID';
    }

    if (!dialog.open) dialog.showModal();
}

function openRandomPaperSpotlight() {
    const pool = filteredPapers.length ? filteredPapers : allPapers;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    triggerHaptic('light');
    openPaperSpotlight(pick);
}

async function fetchPapers() {
    const container = document.getElementById('paper-container');
    const pager = document.getElementById('papers-pager');
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = createSkeletonUI(4, 'card');

    const papers = await fetchWithFallback('./papers.json');
    container.setAttribute('aria-busy', 'false');

    if (!Array.isArray(papers) || papers.length === 0) {
        if (pager) pager.hidden = true;
        container.innerHTML = createErrorUI('Failed to load latest papers. Please check your connection and try again.', fetchPapers);
        return;
    }

    allPapers = papers;
    applyPaperFilters();

    // The hero's figure is the real count from papers.json, never a set number.
    const heroFigure = document.getElementById('hero-figure');
    if (heroFigure) {
        const countEl = document.getElementById('hero-count');
        document.getElementById('hero-count-label').textContent = `papers, latest ${papers[0].date}`;
        heroFigure.hidden = false;
        animateCount(countEl, papers.length);
    }

    announceToScreenReader(`Loaded ${papers.length} research papers`);
    linkSummaries(container);
}

/** Show each title and note at what its cell holds now, from its full text. */
function fitPaperText(container) {
    const titleMax = textBudget(container, 10.5);
    const noteMax = textBudget(container, 8);
    container.querySelectorAll('.paper-title[data-full]').forEach((el) => {
        el.textContent = shorten(el.dataset.full, titleMax);
    });
    container.querySelectorAll('.paper-comment[data-full]').forEach((el) => {
        el.textContent = shorten(el.dataset.full, noteMax);
    });
}

/**
 * Papers that already have a full Thai summary in the research reader get a
 * link to it. Runs after the ledger is on screen and fails silently: the
 * links are an extra, and the ledger must never wait on them.
 */
/** The reader's own count, from the same list the summary links use. */
function showReaderCount(count) {
    const figure = document.getElementById('hero-blog-figure');
    if (!figure || !count) return;
    figure.hidden = false;
    animateCount(document.getElementById('hero-blog-count'), count, (n) => n.toLocaleString('en-GB'));
}

async function linkSummaries(container) {
    const pmids = await fetchWithFallback('./data/blog/pmids.json', null, 1);
    if (!Array.isArray(pmids)) return;
    heldSummaryPmids = new Set(pmids.map(String));
    showReaderCount(heldSummaryPmids.size);
    if (document.getElementById('papers-thai-only')?.getAttribute('aria-pressed') === 'true') {
        applyPaperFilters();
        return;
    }
    container.querySelectorAll('.paper-card[data-pmid]').forEach((card) => {
        const pmid = card.dataset.pmid;
        if (!/^\d+$/.test(pmid) || !heldSummaryPmids.has(pmid) || card.querySelector('.paper-summary-link')) return;
        const link = document.createElement('a');
        link.className = 'paper-summary-link';
        link.href = `blog.html?pmid=${pmid}`;
        link.textContent = 'Read the Thai summary';
        const paperLink = card.querySelector('.paper-link');
        const name = paperLink?.getAttribute('title') || card.querySelector('.paper-title')?.textContent;
        if (name) link.setAttribute('aria-label', `Read the Thai summary of ${name}`);
        const actions = card.querySelector('.paper-card-actions') || card.querySelector('.paper-body');
        actions.prepend(link);
    });
}

// ---------------------------------------------------------------------------
// Clinical systems and tools: grouped by the "category" field of projects.json
// ---------------------------------------------------------------------------
async function fetchProjects() {
    const container = document.getElementById('projects-container');
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = createSkeletonUI(3, 'list');

    const projects = await fetchWithFallback('./projects.json');
    container.setAttribute('aria-busy', 'false');

    if (!Array.isArray(projects) || projects.length === 0) {
        container.innerHTML = createErrorUI('Failed to load projects. Please check your connection.', fetchProjects);
        return;
    }

    // Categories appear in the order they first occur in the file.
    const CATEGORY_TONES = {
        'Clinical tools': 'vermilion',
        'Simulators': 'teal',
        'Research & statistics': 'teal',
    };
    const groups = new Map();
    projects.forEach((project) => {
        const key = project.category || 'Other';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(project);
    });

    const worksMeta = document.getElementById('works-meta');
    if (worksMeta) worksMeta.textContent = `${projects.length} systems, ${groups.size} groups`;

    container.innerHTML = Array.from(groups, ([category, items]) => {
        const tone = CATEGORY_TONES[category];
        const toneAttr = tone ? ` data-tone="${tone}"` : '';
        return `
        <div class="project-group" data-category="${escapeHTML(category)}"${toneAttr}>
            <h3 class="project-group-title">${escapeHTML(category)}</h3>
            <ul class="project-list" role="list">
                ${items.map(project => `
                <li>
                    <a class="project-card" href="${escapeHTML(sanitizeURL(project.url))}" target="_blank" rel="noopener noreferrer">
                        <span class="project-icon">${svg(ICONS[project.icon] || ICONS.layers)}</span>
                        <span class="project-body">
                            <span class="project-title">${escapeHTML(project.title)}${project.status ? ` <span class="project-status">${escapeHTML(project.status)}</span>` : ''}</span>
                            <span class="project-desc">${escapeHTML(project.desc)}</span>
                        </span>
                        <span class="project-external-arrow">${EXTERNAL_ICON}</span>
                    </a>
                </li>`).join('')}
            </ul>
        </div>`;
    }).join('');

    // Interactive category filter tabs on the ultramarine band
    const tabsEl = document.getElementById('works-tabs');
    if (tabsEl) {
        const tabs = [
            { key: 'all', label: 'All', count: projects.length },
            ...Array.from(groups, ([cat, items]) => ({ key: cat, label: cat, count: items.length }))
        ];
        tabsEl.innerHTML = tabs.map((t, i) => `
            <button type="button" class="works-tab" role="tab" data-cat="${escapeHTML(t.key)}" aria-selected="${i === 0 ? 'true' : 'false'}">
                <span>${escapeHTML(t.label)}</span>
                <span class="works-tab-count">${t.count}</span>
            </button>
        `).join('');

        tabsEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.works-tab');
            if (!btn) return;
            const cat = btn.dataset.cat;
            tabsEl.querySelectorAll('.works-tab').forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
            container.querySelectorAll('.project-group').forEach((group) => {
                group.hidden = cat !== 'all' && group.dataset.category !== cat;
            });
            triggerHaptic('light');
        });
    }

    // Subtle magnetic micro-offset on tool icons (fine pointers, motion allowed)
    if (window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
        container.querySelectorAll('.project-card').forEach((card) => {
            const icon = card.querySelector('.project-icon');
            if (!icon) return;
            card.addEventListener('pointermove', (e) => {
                const r = icon.getBoundingClientRect();
                const dx = Math.max(-5, Math.min(5, (e.clientX - (r.left + r.width / 2)) * 0.14));
                const dy = Math.max(-5, Math.min(5, (e.clientY - (r.top + r.height / 2)) * 0.14));
                icon.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
                icon.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
            });
            card.addEventListener('pointerleave', () => {
                icon.style.setProperty('--mag-x', '0px');
                icon.style.setProperty('--mag-y', '0px');
            });
        });
    }
}

function setupHeroPointerField() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const hero = document.getElementById('hero-section');
    const field = hero?.querySelector('.hero-field');
    if (!hero || !field) return;

    let target = 0;
    let current = 0;
    let raf = null;

    const step = () => {
        current += (target - current) * 0.1;
        if (Math.abs(target - current) < 0.08) {
            current = target;
            field.style.setProperty('--field-pointer', `${current.toFixed(2)}px`);
            raf = null;
            return;
        }
        field.style.setProperty('--field-pointer', `${current.toFixed(2)}px`);
        raf = requestAnimationFrame(step);
    };

    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

    hero.addEventListener('pointermove', (e) => {
        const ratio = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        target = ratio * 26;
        kick();
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
        target = 0;
        kick();
    });
}

function setupScrollProgressAndRail() {
    const bar = document.getElementById('page-progress-bar');
    const rail = document.getElementById('section-rail');
    const supportsScrollTimeline = CSS.supports && CSS.supports('animation-timeline: scroll()');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (bar && (!supportsScrollTimeline || reduced)) {
        const updateBar = () => {
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const pct = Math.min(1, Math.max(0, window.scrollY / max));
            bar.style.transform = `scaleX(${pct})`;
        };
        window.addEventListener('scroll', updateBar, { passive: true });
        window.addEventListener('resize', updateBar, { passive: true });
        updateBar();
    }

    if (!rail || !('IntersectionObserver' in window)) return;
    const links = Array.from(rail.querySelectorAll('.rail-link'));
    const sections = links.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
    if (!sections.length) return;

    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            links.forEach((a) => a.setAttribute('aria-current', a.dataset.section === id ? 'true' : 'false'));
            rail.classList.toggle('is-on-field', id === 'works-section' || id === 'close-section');
        });
    }, { rootMargin: '-40% 0px -45% 0px', threshold: 0 });

    sections.forEach((sec) => io.observe(sec));
}

function setupPaperInteractiveControls() {
    const filterInput = document.getElementById('papers-filter-input');
    const thaiBtn = document.getElementById('papers-thai-only');
    const randomBtn = document.getElementById('papers-random-btn');
    const track = document.getElementById('paper-container');
    const spotlight = document.getElementById('paper-spotlight');
    const closeBtn = document.getElementById('spotlight-close-btn');
    const copyBtn = document.getElementById('spotlight-copy-pmid');
    const nextRandomBtn = document.getElementById('spotlight-random-btn');

    if (filterInput) filterInput.addEventListener('input', debounce(applyPaperFilters, 160));
    if (thaiBtn) {
        thaiBtn.addEventListener('click', () => {
            const next = thaiBtn.getAttribute('aria-pressed') !== 'true';
            thaiBtn.setAttribute('aria-pressed', String(next));
            triggerHaptic('light');
            applyPaperFilters();
        });
    }
    if (randomBtn) randomBtn.addEventListener('click', openRandomPaperSpotlight);
    if (nextRandomBtn) nextRandomBtn.addEventListener('click', openRandomPaperSpotlight);
    if (closeBtn && spotlight) closeBtn.addEventListener('click', () => spotlight.close());

    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const pmid = copyBtn.dataset.pmid;
            if (!pmid) return;
            try {
                await navigator.clipboard.writeText(pmid);
                copyBtn.textContent = 'Copied PMID';
                triggerHaptic('light');
                setTimeout(() => { copyBtn.textContent = 'Copy PMID'; }, 1600);
            } catch (e) { /* clipboard blocked */ }
        });
    }

    if (track) {
        track.addEventListener('click', (e) => {
            const btn = e.target.closest('.paper-preview-btn');
            if (!btn) return;
            const pmid = btn.dataset.previewPmid;
            const paper = allPapers.find((p) => String(p.pmid) === pmid);
            if (paper) openPaperSpotlight(paper);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const track = document.getElementById('paper-container');
    window.addEventListener('resize', debounce(() => fitPaperText(track), 150), { passive: true });
    fetchPapers();
    fetchProjects();
    setupPaperInteractiveControls();
    setupHeroPointerField();
    setupScrollProgressAndRail();
    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    setupBackToTop();
    setupHelloWorldPortal();

    if (window.NTWKKM && window.NTWKKM.registerCommands) {
        window.NTWKKM.registerCommands([
            {
                group: 'Homepage',
                title: 'Random paper spotlight',
                sub: 'Surface a random PubMed paper & Thai note',
                meta: 'RANDOM',
                keywords: 'random surprise paper spotlight',
                run: openRandomPaperSpotlight
            },
            {
                group: 'Homepage',
                title: 'Jump to Latest Papers',
                sub: 'Section 02 — PubMed research ledger',
                meta: '02',
                keywords: 'papers pubmed research',
                run: () => document.getElementById('papers-section')?.scrollIntoView({ behavior: 'smooth' })
            },
            {
                group: 'Homepage',
                title: 'Jump to Clinical Systems & Tools',
                sub: 'Section 03 — Ultramarine tool index',
                meta: '03',
                keywords: 'tools clinical simulators works',
                run: () => document.getElementById('works-section')?.scrollIntoView({ behavior: 'smooth' })
            }
        ]);
    }
});

/**
 * The footer name scrolls back to the top. Without JavaScript the #top link
 * still jumps there. With it the scroll is smooth (instant under reduced
 * motion), the URL keeps no hash, and focus lands on the top wordmark.
 * The square turns on tap too, since touch screens have no hover.
 */
function setupBackToTop() {
    const link = document.getElementById('back-to-top');
    if (!link) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    link.addEventListener('click', (e) => {
        e.preventDefault();
        // A hash left by an earlier jump (#papers-section ...) would point
        // away from the top; drop it, keeping the query and history state.
        if (window.location.hash) {
            history.replaceState(history.state, '', window.location.pathname + window.location.search);
        }
        link.classList.add('is-turning');
        setTimeout(() => link.classList.remove('is-turning'), 600);
        window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
        const home = document.querySelector('.masthead .wordmark');
        if (home) home.focus({ preventScroll: true });
    });
}

// ---------------------------------------------------------------------------
// hello_world side-scrolling pixel portal at the foot of index.html
// Assets live locally in assets/hello_world/ (copied from hello_world).
// ---------------------------------------------------------------------------
function setupHelloWorldPortal() {
    const portalWrap = document.getElementById('hw-portal');
    const stage = document.getElementById('hw-stage');
    const canvas = document.getElementById('hw-canvas');
    const enterLink = document.getElementById('hw-enter-link');
    const pauseBtn = document.getElementById('hw-pause-btn');
    if (!portalWrap || !stage || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const TARGET_URL = enterLink?.href || 'https://ntwkkm.github.io/hello_world/';
    const ASSET_BASE = 'assets/hello_world/';
    const WORLD_H = 112;
    const GROUND_Y = 92;
    const SPRITE_CELL = 96;
    const SPRITE_DRAW = 48;
    const GRAVITY = 680;
    const JUMP_VEL = -215;
    const WARP_DURATION = 0.28;

    const CLIPS = {
        idle: { frames: [0, 0, 0, 1, 2, 3, 4, 4, 5, 6], fps: 10, loop: true },
        run: { frames: [7, 8, 9, 10, 11, 12, 13, 14], fps: 14.1, loop: true },
        jump: { frames: [23, 24, 25, 26], fps: 14, loop: false },
        fall: { frames: [27], fps: 14, loop: false },
        land: { frames: [28, 29], fps: 14, loop: false },
    };

    // Exact atlas rectangles from hello_world/assets/world/props.json
    const PROPS = {
        house1: { x: 232, y: 0, w: 96, h: 104 },
        tree1: { x: 320, y: 152, w: 64, h: 88 },
        tree2: { x: 386, y: 152, w: 60, h: 80 },
        tree3: { x: 196, y: 152, w: 72, h: 96 },
        pine: { x: 270, y: 152, w: 48, h: 96 },
        bush: { x: 374, y: 324, w: 32, h: 24 },
        rock: { x: 468, y: 324, w: 26, h: 20 },
        crate: { x: 442, y: 324, w: 24, h: 24 },
        lamp: { x: 0, y: 324, w: 20, h: 56 },
        coin: { x: 46, y: 382, w: 16, h: 16 },
        p_side: { x: 350, y: 258, w: 48, h: 64 },
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const images = {};
    let assetsStarted = false;

    let viewW = 480;
    let scale = 1.5;
    let dpr = 1;
    let worldW = 740;
    let portalX = 688;
    let autoSpeed = 240;
    let scenery = [];
    let coins = [];
    let jumpTriggers = [];
    let particles = [];

    const keys = { left: false, right: false };
    let activePointerId = null;
    let pointerStartX = 0;
    let pointerDragged = false;
    let dragDir = 0;

    let inView = false;
    let paused = false;
    let autoRun = false;
    let warping = false;
    let warpElapsed = 0;
    let warpNavigated = false;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;

    const player = {
        x: 64,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        landTimer: 0,
        clip: 'idle',
        frameTime: 0,
        dustTimer: 0,
    };
    let camX = 0;

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    function syncPauseButton() {
        if (!pauseBtn) return;
        pauseBtn.textContent = paused ? 'Play' : 'Pause';
        pauseBtn.setAttribute('aria-label', paused ? 'Play scene animation' : 'Pause scene animation');
    }

    function loadAssets() {
        if (assetsStarted) return;
        assetsStarted = true;
        const manifest = {
            side: 'side.png',
            bg0: 'bg_side_0.png',
            bg1: 'bg_side_1.png',
            bg2: 'bg_side_2.png',
            bg3: 'bg_side_3.png',
            tiles: 'tiles.png',
            props: 'props.png',
        };
        const onLoad = () => {
            render();
            syncLoop();
        };
        Object.entries(manifest).forEach(([key, file]) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = onLoad;
            img.onerror = onLoad;
            img.src = ASSET_BASE + file;
            images[key] = img;
        });
    }

    function buildWorld() {
        const scrollSpan = Math.round(clamp(viewW * 0.42, 240, 320));
        worldW = Math.max(Math.round(viewW + scrollSpan), 560);
        portalX = worldW - 52;
        autoSpeed = clamp(Math.round(worldW * 0.34), 210, 300);

        // Space obstacles beyond one full jump arc so both auto-hops always land cleanly
        const span = Math.max(240, portalX - 150);
        const jumpAirTime = (2 * Math.abs(JUMP_VEL)) / GRAVITY;
        const minJumpGap = Math.ceil(jumpAirTime * autoSpeed + 28);
        const crateX = Math.round(140 + span * 0.34);
        const rockX = Math.min(portalX - 68, Math.max(Math.round(140 + span * 0.78), crateX + minJumpGap));

        scenery = [
            { k: 'house1', x: 54, s: 0.62, layer: 0 },
            { k: 'lamp', x: 108, s: 0.66, layer: 0 },
            { k: 'tree1', x: 148, s: 0.68, layer: 0 },
            { k: 'bush', x: Math.round(140 + span * 0.16), s: 0.8, layer: 0 },
            { k: 'pine', x: Math.round(140 + span * 0.56), s: 0.72, layer: 0 },
            { k: 'crate', x: crateX, s: 0.75, layer: 1 },
            { k: 'tree2', x: Math.round((crateX + rockX) / 2), s: 0.68, layer: 0 },
            { k: 'rock', x: rockX, s: 0.75, layer: 1 },
            { k: 'tree3', x: Math.min(portalX - 76, Math.round(140 + span * 0.88)), s: 0.66, layer: 0 },
            { k: 'lamp', x: portalX - 42, s: 0.66, layer: 0 },
        ];

        jumpTriggers = [crateX - 28, rockX - 26];

        coins = [
            { x: crateX - 18, y: GROUND_Y - 28, taken: false },
            { x: crateX, y: GROUND_Y - 38, taken: false },
            { x: crateX + 18, y: GROUND_Y - 28, taken: false },
            { x: rockX, y: GROUND_Y - 32, taken: false },
        ];
    }

    function resize() {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        scale = rect.height / WORLD_H;
        viewW = Math.max(200, rect.width / scale);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        const prevRatio = worldW > 0 ? player.x / worldW : 0;
        buildWorld();
        if (!autoRun && !warping && prevRatio <= 0.15) {
            player.x = 64;
        } else {
            player.x = clamp(player.x, 24, portalX - 16);
        }
        camX = clamp(player.x - viewW * 0.34, 0, Math.max(0, worldW - viewW));
        render();
    }

    function resetStage() {
        autoRun = false;
        warping = false;
        warpElapsed = 0;
        warpNavigated = false;
        keys.left = false;
        keys.right = false;
        activePointerId = null;
        pointerDragged = false;
        dragDir = 0;
        player.x = 64;
        player.y = GROUND_Y;
        player.vx = 0;
        player.vy = 0;
        player.facing = 1;
        player.grounded = true;
        player.landTimer = 0;
        player.clip = 'idle';
        player.frameTime = 0;
        particles = [];
        coins.forEach((c) => { c.taken = false; });
        camX = 0;
        stage.classList.remove('is-active', 'is-warping');
        render();
        syncLoop();
    }

    function spawnParticles(x, y, count, gold) {
        for (let i = 0; i < count; i += 1) {
            const angle = gold
                ? (Math.PI * 2 * i) / count + Math.random() * 0.4
                : -Math.PI * (0.2 + Math.random() * 0.6);
            const speed = gold ? 28 + Math.random() * 34 : 14 + Math.random() * 24;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - (gold ? 18 : 6),
                life: 0,
                max: gold ? 0.42 : 0.28,
                size: gold ? 2 : 1.5,
                gold,
            });
        }
    }

    function triggerJump() {
        if (!player.grounded || warping) return;
        player.vy = JUMP_VEL;
        player.grounded = false;
        player.clip = 'jump';
        player.frameTime = 0;
        spawnParticles(player.x, GROUND_Y, 4, false);
    }

    function navigateToTarget() {
        if (warpNavigated) return;
        warpNavigated = true;
        window.location.assign(TARGET_URL);
    }

    function startCrossing() {
        if (warping) return;
        if (reducedMotion.matches) {
            navigateToTarget();
            return;
        }
        loadAssets();
        if (paused) {
            paused = false;
            syncPauseButton();
        }
        autoRun = true;
        stage.classList.add('is-active');
        announceToScreenReader('Crossing into hello_world');
        syncLoop();
    }

    function beginWarp() {
        if (warping) return;
        warping = true;
        warpElapsed = 0;
        autoRun = false;
        player.vx = 0;
        spawnParticles(portalX, GROUND_Y - 26, 12, true);
        stage.classList.add('is-warping');
    }

    function step(dt) {
        elapsed += dt;

        // Advance warp delay only across eligible animated frames so Pause/off-screen suspends it
        if (warping) {
            warpElapsed += dt;
            if (warpElapsed >= WARP_DURATION) {
                navigateToTarget();
            }
        }

        // Determine desired horizontal direction
        let moveDir = 0;
        if (warping) {
            moveDir = 0;
        } else if (autoRun) {
            moveDir = 1;
        } else if (dragDir !== 0) {
            moveDir = dragDir;
        } else if (keys.right && !keys.left) {
            moveDir = 1;
        } else if (keys.left && !keys.right) {
            moveDir = -1;
        }

        const speed = autoRun ? autoSpeed : 185;
        player.vx = moveDir * speed;
        if (moveDir !== 0) {
            player.facing = moveDir;
            stage.classList.add('is-active');
        }

        // Auto-hop over obstacles during auto-run so the hero collects the coin arc
        if (autoRun && player.grounded) {
            for (let i = 0; i < jumpTriggers.length; i += 1) {
                const tx = jumpTriggers[i];
                if (player.x >= tx - 8 && player.x <= tx + 10) {
                    triggerJump();
                    break;
                }
            }
        }

        const prevX = player.x;
        player.x = clamp(player.x + player.vx * dt, 22, portalX);

        if (!player.grounded) {
            player.vy += GRAVITY * dt;
            player.y += player.vy * dt;
            if (player.y >= GROUND_Y) {
                player.y = GROUND_Y;
                player.vy = 0;
                player.grounded = true;
                player.landTimer = 0.12;
                spawnParticles(player.x, GROUND_Y, 4, false);
            }
        } else if (player.landTimer > 0) {
            player.landTimer = Math.max(0, player.landTimer - dt);
        }

        // Running heel dust
        if (player.grounded && Math.abs(player.vx) > 20) {
            player.dustTimer += dt;
            if (player.dustTimer >= 0.14) {
                player.dustTimer = 0;
                spawnParticles(player.x - player.facing * 8, GROUND_Y, 2, false);
            }
        }

        // Choose sprite clip
        let nextClip = 'idle';
        if (!player.grounded) {
            nextClip = player.vy < -30 ? 'jump' : 'fall';
        } else if (player.landTimer > 0 && Math.abs(player.vx) < 10) {
            nextClip = 'land';
        } else if (Math.abs(player.vx) > 10) {
            nextClip = 'run';
        }
        if (nextClip !== player.clip) {
            player.clip = nextClip;
            player.frameTime = 0;
        } else {
            player.frameTime += dt;
        }

        // Coin pickup
        for (let i = 0; i < coins.length; i += 1) {
            const c = coins[i];
            if (c.taken) continue;
            const dx = player.x - c.x;
            const dy = (player.y - 20) - c.y;
            if (dx * dx + dy * dy < 20 * 20) {
                c.taken = true;
                spawnParticles(c.x, c.y, 7, true);
            }
        }

        // Smooth side-scrolling camera follow
        const maxCam = Math.max(0, worldW - viewW);
        const targetCam = clamp(player.x - viewW * 0.34, 0, maxCam);
        camX += (targetCam - camX) * Math.min(1, dt * 7.5);

        // Update particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
            const p = particles[i];
            p.life += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 120 * dt;
            if (p.life >= p.max) particles.splice(i, 1);
        }

        // Enter portal only on an active rightward step into the archway (never from resize clamping)
        if (!warping && player.vx > 0 && player.x > prevX && player.x >= portalX - 10) {
            beginWarp();
        }
    }

    function drawParallaxStrip(img, sy, sh, drawY, drawH, rate, drift) {
        if (!img || !img.complete || !img.naturalWidth) return;
        const tileW = Math.round((img.naturalWidth * drawH) / sh);
        if (tileW <= 0) return;
        let offset = -((camX * rate + drift) % tileW);
        if (offset > 0) offset -= tileW;
        for (let x = offset; x < viewW; x += tileW) {
            ctx.drawImage(img, 0, sy, img.naturalWidth, sh, Math.floor(x), drawY, tileW + 1, drawH);
        }
    }

    function drawProp(name, worldX, groundY, propScale) {
        const img = images.props;
        const r = PROPS[name];
        if (!img || !img.complete || !img.naturalWidth || !r) return;
        const dw = Math.round(r.w * propScale);
        const dh = Math.round(r.h * propScale);
        const sx = Math.round(worldX - camX - dw / 2);
        if (sx + dw < -16 || sx > viewW + 16) return;
        ctx.drawImage(img, r.x, r.y, r.w, r.h, sx, Math.round(groundY - dh), dw, dh);
    }

    function render() {
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, viewW, WORLD_H);

        // 1. Sky + sun (bg_side_0.png) — keep exact 1:1 aspect ratio so sun stays circular
        if (images.bg0?.complete && images.bg0.naturalWidth) {
            const img = images.bg0;
            const sy = 150;
            const sh = img.naturalHeight - sy;
            const drawH = GROUND_Y + 2;
            const drawW = Math.round((img.naturalWidth * drawH) / sh);
            // Stretch a clean cloud/sun-free sky column across the full viewport first
            ctx.drawImage(img, img.naturalWidth - 16, sy, 16, sh, 0, 0, viewW, drawH);
            const sunX = Math.round(viewW * 0.12 - camX * 0.06);
            ctx.drawImage(img, 0, sy, img.naturalWidth, sh, sunX, 0, drawW, drawH);
        }

        // 2. Parallax clouds, distant mountains, pine treeline
        drawParallaxStrip(images.bg1, 155, 220, 4, 52, 0.12, elapsed * 5);
        drawParallaxStrip(images.bg2, 330, 182, GROUND_Y - 48, 50, 0.24, 0);
        drawParallaxStrip(images.bg3, 386, 126, GROUND_Y - 30, 32, 0.44, 0);

        // 3. Background scenery props
        scenery.forEach((p) => {
            if (p.layer === 0) drawProp(p.k, p.x, GROUND_Y + 1, p.s);
        });

        // 4. Destination portal (p_side) with subtle pulsing aura
        const portalScreenX = Math.round(portalX - camX);
        if (portalScreenX > -60 && portalScreenX < viewW + 60) {
            const pulse = 0.22 + 0.12 * Math.sin(elapsed * 3.6);
            ctx.save();
            const grad = ctx.createRadialGradient(
                portalScreenX, GROUND_Y - 26, 4,
                portalScreenX, GROUND_Y - 26, 36
            );
            grad.addColorStop(0, `rgba(130, 240, 180, ${pulse + 0.18})`);
            grad.addColorStop(1, 'rgba(130, 240, 180, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(portalScreenX, GROUND_Y - 26, 36, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            drawProp('p_side', portalX, GROUND_Y + 1, 0.86);

            // Pixel signpost label floating gently above portal
            const bob = Math.round(Math.sin(elapsed * 2.8) * 1.5);
            ctx.save();
            ctx.font = '600 8px ui-monospace, Menlo, monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(12, 16, 28, 0.72)';
            ctx.fillRect(portalScreenX - 31, GROUND_Y - 70 + bob, 62, 12);
            ctx.fillStyle = '#f5f4ef';
            ctx.fillText('hello_world', portalScreenX, GROUND_Y - 61 + bob);
            ctx.restore();
        }

        // 5. Grass + dirt ground tiles (tiles.png row 3: cols 0-2 grass top, 3-5 dirt fill)
        if (images.tiles?.complete && images.tiles.naturalWidth) {
            const tile = 16;
            // Solid soil backing sampled from tiles.png prevents subpixel seams at fractional zoom
            ctx.drawImage(images.tiles, 52, 54, 8, 8, 0, GROUND_Y + 4, viewW, WORLD_H - GROUND_Y);
            const startCol = Math.floor(camX / tile);
            const endCol = Math.ceil((camX + viewW) / tile) + 1;
            for (let col = startCol; col <= endCol; col += 1) {
                const x0 = Math.floor(col * tile - camX);
                const w = Math.floor((col + 1) * tile - camX) - x0;
                const topIdx = ((col % 3) + 3) % 3;
                const fillIdx = 3 + (((col * 2) % 3 + 3) % 3);
                ctx.drawImage(images.tiles, topIdx * tile, 48, tile, tile, x0, GROUND_Y, w, tile);
                ctx.drawImage(images.tiles, fillIdx * tile, 48, tile, tile, x0, GROUND_Y + tile, w, tile);
            }
        }

        // 6. Midground obstacle props (crate, rock) + bobbing coins
        scenery.forEach((p) => {
            if (p.layer === 1) drawProp(p.k, p.x, GROUND_Y + 1, p.s);
        });

        coins.forEach((c, idx) => {
            if (c.taken) return;
            const bob = Math.sin(elapsed * 4.2 + idx * 0.9) * 2.5;
            drawProp('coin', c.x, c.y + 6 + bob, 0.72);
        });

        // 7. Player character sprite (assets/hello_world/side.png, 96x96 HD cells)
        if (images.side?.complete && images.side.naturalWidth) {
            const clip = CLIPS[player.clip] || CLIPS.idle;
            const rawIdx = Math.floor(player.frameTime * clip.fps);
            const frameSlot = clip.loop
                ? rawIdx % clip.frames.length
                : Math.min(rawIdx, clip.frames.length - 1);
            const frameId = clip.frames[frameSlot];
            const col = frameId % 8;
            const row = Math.floor(frameId / 8);

            const px = Math.round(player.x - camX);
            const py = Math.round(player.y);

            // Ground contact shadow
            const heightOff = Math.max(0, GROUND_Y - player.y);
            const shadowScale = Math.max(0.45, 1 - heightOff / 75);
            ctx.save();
            ctx.fillStyle = 'rgba(12, 16, 28, 0.28)';
            ctx.beginPath();
            ctx.ellipse(px, GROUND_Y + 1, 10 * shadowScale, 2.5 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(px, py + 1);
            if (player.facing < 0) ctx.scale(-1, 1);
            const warpShrink = warping ? 0.78 : 1;
            ctx.scale(warpShrink, warpShrink);
            ctx.drawImage(
                images.side,
                col * SPRITE_CELL,
                row * SPRITE_CELL,
                SPRITE_CELL,
                SPRITE_CELL,
                -SPRITE_DRAW / 2,
                -SPRITE_DRAW,
                SPRITE_DRAW,
                SPRITE_DRAW
            );
            ctx.restore();
        }

        // 8. Pixel dust & coin-sparkle particles
        particles.forEach((p) => {
            const alpha = Math.max(0, 1 - p.life / p.max);
            ctx.fillStyle = p.gold
                ? `rgba(255, 224, 122, ${alpha})`
                : `rgba(235, 228, 214, ${alpha * 0.8})`;
            ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
        });
    }

    function resolveReducedMotion() {
        if (!reducedMotion.matches || (!autoRun && !warping)) return false;
        autoRun = false;
        warping = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        navigateToTarget();
        return true;
    }

    function frame(ts) {
        rafId = 0;
        if (resolveReducedMotion()) return;
        if (!shouldAnimate()) return;
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        step(dt);
        render();
        rafId = requestAnimationFrame(frame);
    }

    function shouldAnimate() {
        return inView && !document.hidden && !paused && !reducedMotion.matches;
    }

    function syncLoop() {
        if (resolveReducedMotion()) return;
        if (shouldAnimate()) {
            if (!rafId) {
                lastTs = 0;
                rafId = requestAnimationFrame(frame);
            }
        } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    // Click / tap stage -> auto-run across scrolling world into hello_world;
    // horizontal drag -> steer character manually. Track initiating pointerId only.
    stage.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || warping || activePointerId !== null) return;
        activePointerId = e.pointerId;
        pointerStartX = e.clientX;
        pointerDragged = false;
        dragDir = 0;
    });

    stage.addEventListener('pointermove', (e) => {
        if (activePointerId !== e.pointerId || warping) return;
        const dx = e.clientX - pointerStartX;
        if (Math.abs(dx) > 12) {
            if (!pointerDragged) {
                try { stage.setPointerCapture(e.pointerId); } catch (_) {}
            }
            pointerDragged = true;
            autoRun = false;
            dragDir = dx > 0 ? 1 : -1;
            syncLoop();
        }
    });

    const clearPointer = (pointerId) => {
        if (pointerId !== null) {
            try {
                if (stage.hasPointerCapture && stage.hasPointerCapture(pointerId)) {
                    stage.releasePointerCapture(pointerId);
                }
            } catch (_) {}
        }
        activePointerId = null;
        pointerDragged = false;
        dragDir = 0;
    };

    const isInsideStage = (e) => {
        const r = stage.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };

    window.addEventListener('pointerup', (e) => {
        if (activePointerId !== e.pointerId) return;
        const wasDrag = pointerDragged;
        const releasedInside = isInsideStage(e);
        clearPointer(e.pointerId);
        if (!wasDrag && releasedInside) {
            stage.focus({ preventScroll: true });
            startCrossing();
        }
    });

    window.addEventListener('pointercancel', (e) => {
        if (activePointerId !== e.pointerId) return;
        clearPointer(e.pointerId);
    });

    // Keyboard play when stage is focused
    stage.addEventListener('keydown', (e) => {
        if (warping) return;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            keys.right = true;
            syncLoop();
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            e.preventDefault();
            autoRun = false;
            keys.left = true;
            syncLoop();
        } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            e.preventDefault();
            triggerJump();
            syncLoop();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            startCrossing();
        }
    });

    stage.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    });

    stage.addEventListener('blur', () => {
        keys.left = false;
        keys.right = false;
        dragDir = 0;
    });

    // Direct link also triggers the crossing animation unless opened in a new tab or reduced motion
    if (enterLink) {
        enterLink.addEventListener('click', (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            if (reducedMotion.matches || warping) return;
            e.preventDefault();
            stage.scrollIntoView({ block: 'nearest' });
            stage.focus({ preventScroll: true });
            startCrossing();
        });
    }

    if (pauseBtn) {
        syncPauseButton();
        pauseBtn.addEventListener('click', () => {
            paused = !paused;
            syncPauseButton();
            syncLoop();
        });
    }

    document.addEventListener('visibilitychange', syncLoop);
    if (reducedMotion.addEventListener) {
        reducedMotion.addEventListener('change', () => {
            if (resolveReducedMotion()) return;
            render();
            syncLoop();
        });
    }
    window.addEventListener('resize', debounce(resize, 150), { passive: true });
    window.addEventListener('pageshow', (e) => {
        if (e.persisted || warping) resetStage();
    });

    // Load assets lazily when approaching the footer, and animate only while visible
    if ('IntersectionObserver' in window) {
        const loader = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                loadAssets();
                loader.disconnect();
            }
        }, { rootMargin: '400px 0px' });
        loader.observe(portalWrap);

        const runner = new IntersectionObserver((entries) => {
            inView = entries.some((entry) => entry.isIntersecting);
            if (inView) loadAssets();
            syncLoop();
        }, { threshold: 0.05 });
        runner.observe(stage);
    } else {
        inView = true;
        loadAssets();
    }

    resize();
}

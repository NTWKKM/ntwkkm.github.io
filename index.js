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
// hello_world side-scrolling Studio Ghibli HD portal at the foot of index.html
// Assets live locally in assets/hello_world/ (synced from hello_world).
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
    const WORLD_H = 180;
    const GROUND_Y = 148;
    const SPRITE_CELL = 192;
    const SPRITE_DRAW = 74;
    const GRAVITY = 880;
    const JUMP_VEL = -295;
    const SPRING_VEL = -365;
    const WARP_DURATION = 0.28;

    // Exact animation clips from hello_world/assets/sprites/hd/side.json (ghibli_hd)
    const CLIPS = {
        idle: { frames: [0, 1, 2, 3, 2, 1], fps: 6, loop: true },
        run: { frames: [8, 9, 10, 11], fps: 11.5, loop: true },
        jump: { frames: [24, 25, 26, 27], fps: 12, loop: false },
        fall: { frames: [28, 29, 30, 31], fps: 9.5, loop: true },
        land: { frames: [4, 5], fps: 12, loop: false },
        spring: { frames: [22, 23], fps: 7.5, loop: false },
    };

    // Exact atlas rectangles from hello_world/assets/sprites/hd/props.json (256x256 cells)
    const PROPS = {
        cat_idle: { x: 0, y: 0, w: 256, h: 256 },
        cat_walk: { x: 256, y: 0, w: 256, h: 256 },
        shrine_unlit: { x: 512, y: 0, w: 256, h: 256 },
        shrine_lit: { x: 768, y: 0, w: 256, h: 256 },
        checkpoint_unlit: { x: 0, y: 256, w: 256, h: 256 },
        checkpoint_lit: { x: 256, y: 256, w: 256, h: 256 },
        sky_relic: { x: 512, y: 256, w: 256, h: 256 },
        spring_canopy: { x: 768, y: 256, w: 256, h: 256 },
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const images = {};
    let assetsStarted = false;

    let viewW = 540;
    let scale = 1.2;
    let dpr = 1;
    let worldW = 840;
    let portalX = 772;
    let autoSpeed = 260;
    let catX = 112;
    let springX = 340;
    let springBounce = 0;
    let lanterns = [];
    let relics = [];
    let jumpTriggers = [];
    let particles = [];
    let motes = [];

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
        x: 68,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        springing: false,
        landTimer: 0,
        clip: 'idle',
        frameTime: 0,
        dustTimer: 0,
    };
    let camX = 0;

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const hash1 = (n) => {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
    };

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
            props: 'props.png',
            bg: 'bg_windmill_cliffs.jpg',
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
        const scrollSpan = Math.round(clamp(viewW * 0.45, 260, 380));
        worldW = Math.max(Math.round(viewW + scrollSpan), 680);
        portalX = worldW - 68;
        autoSpeed = clamp(Math.round(worldW * 0.34), 230, 320);

        const span = Math.max(280, portalX - 180);
        catX = 122;
        const lamp1X = Math.round(160 + span * 0.16);
        springX = Math.round(160 + span * 0.42);
        const shrineX = Math.min(portalX - 110, Math.round(160 + span * 0.74));
        const lamp2X = portalX - 62;

        lanterns = [
            { kind: 'checkpoint', x: lamp1X, drawH: 76, lit: false },
            { kind: 'shrine', x: shrineX, drawH: 64, lit: false },
            { kind: 'checkpoint', x: lamp2X, drawH: 76, lit: false },
        ];

        // Auto-hop trigger for the shrine's floating sky relic; spring canopy auto-launches on contact
        jumpTriggers = [shrineX - 48];

        relics = [
            { x: springX + 26, y: GROUND_Y - 72, taken: false },
            { x: springX + 64, y: GROUND_Y - 94, taken: false },
            { x: springX + 102, y: GROUND_Y - 78, taken: false },
            { x: shrineX, y: GROUND_Y - 70, taken: false },
        ];

        if (motes.length === 0) {
            for (let i = 0; i < 16; i += 1) {
                motes.push({
                    x: hash1(i * 3 + 1),
                    y: 0.1 + hash1(i * 3 + 2) * 0.72,
                    speed: 0.012 + hash1(i * 3 + 3) * 0.018,
                    size: 1.4 + hash1(i * 5 + 4) * 1.8,
                    phase: hash1(i * 7 + 5) * Math.PI * 2,
                    warm: i % 3 !== 0,
                });
            }
        }
    }

    function resize() {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        scale = rect.height / WORLD_H;
        viewW = Math.max(240, rect.width / scale);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        const prevRatio = worldW > 0 ? player.x / worldW : 0;
        buildWorld();
        if (!autoRun && !warping && prevRatio <= 0.15) {
            player.x = 68;
        } else {
            player.x = clamp(player.x, 28, portalX - 18);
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
        springBounce = 0;
        player.x = 68;
        player.y = GROUND_Y;
        player.vx = 0;
        player.vy = 0;
        player.facing = 1;
        player.grounded = true;
        player.springing = false;
        player.landTimer = 0;
        player.clip = 'idle';
        player.frameTime = 0;
        particles = [];
        relics.forEach((r) => { r.taken = false; });
        lanterns.forEach((l) => { l.lit = false; });
        camX = 0;
        stage.classList.remove('is-active', 'is-warping');
        render();
        syncLoop();
    }

    function spawnParticles(x, y, count, tone) {
        for (let i = 0; i < count; i += 1) {
            const radial = tone === 'relic' || tone === 'gold';
            const angle = radial
                ? (Math.PI * 2 * i) / count + Math.random() * 0.45
                : -Math.PI * (0.18 + Math.random() * 0.64);
            const speed = radial ? 34 + Math.random() * 44 : 18 + Math.random() * 28;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - (radial ? 22 : 8),
                life: 0,
                max: radial ? 0.52 : 0.34,
                size: radial ? 2.6 : 2.1,
                tone,
            });
        }
    }

    function triggerJump() {
        if (!player.grounded || warping) return;
        player.vy = JUMP_VEL;
        player.grounded = false;
        player.springing = false;
        player.clip = 'jump';
        player.frameTime = 0;
        spawnParticles(player.x, GROUND_Y, 5, 'dust');
    }

    function triggerSpringLaunch() {
        player.vy = SPRING_VEL;
        player.grounded = false;
        player.springing = true;
        player.clip = 'spring';
        player.frameTime = 0;
        springBounce = 1;
        spawnParticles(springX, GROUND_Y - 26, 9, 'gold');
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
        spawnParticles(portalX, GROUND_Y - 38, 16, 'relic');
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

        if (springBounce > 0) {
            springBounce = Math.max(0, springBounce - dt * 3.4);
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

        const speed = autoRun ? autoSpeed : 210;
        player.vx = moveDir * speed;
        if (moveDir !== 0) {
            player.facing = moveDir;
            stage.classList.add('is-active');
        }

        // Auto-hop before floating relic near shrine
        if (autoRun && player.grounded) {
            for (let i = 0; i < jumpTriggers.length; i += 1) {
                const tx = jumpTriggers[i];
                if (player.x >= tx - 10 && player.x <= tx + 12) {
                    triggerJump();
                    break;
                }
            }
        }

        const prevX = player.x;
        player.x = clamp(player.x + player.vx * dt, 26, portalX);

        // Bounce off the red-and-cream spring canopy when stepping onto it
        if (
            !warping &&
            player.vy >= -40 &&
            Math.abs(player.x - springX) < 18 &&
            player.y >= GROUND_Y - 26 &&
            springBounce <= 0.25
        ) {
            triggerSpringLaunch();
        }

        if (!player.grounded) {
            player.vy += GRAVITY * dt;
            player.y += player.vy * dt;
            if (player.y >= GROUND_Y) {
                player.y = GROUND_Y;
                player.vy = 0;
                player.grounded = true;
                player.springing = false;
                player.landTimer = 0.14;
                spawnParticles(player.x, GROUND_Y, 5, 'dust');
            }
        } else if (player.landTimer > 0) {
            player.landTimer = Math.max(0, player.landTimer - dt);
        }

        // Running heel dust
        if (player.grounded && Math.abs(player.vx) > 20) {
            player.dustTimer += dt;
            if (player.dustTimer >= 0.15) {
                player.dustTimer = 0;
                spawnParticles(player.x - player.facing * 12, GROUND_Y, 2, 'dust');
            }
        }

        // Choose sprite clip
        let nextClip = 'idle';
        if (!player.grounded) {
            if (player.springing && player.vy < -60) {
                nextClip = 'spring';
            } else {
                nextClip = player.vy < -35 ? 'jump' : 'fall';
            }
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

        // Light up streetlamps & mossy stone shrine as the hero passes
        for (let i = 0; i < lanterns.length; i += 1) {
            const l = lanterns[i];
            if (!l.lit && player.x >= l.x - 18) {
                l.lit = true;
                spawnParticles(l.x, GROUND_Y - l.drawH * 0.62, 8, 'gold');
            }
        }

        // Sky relic pickup
        for (let i = 0; i < relics.length; i += 1) {
            const r = relics[i];
            if (r.taken) continue;
            const dx = player.x - r.x;
            const dy = (player.y - 32) - r.y;
            if (dx * dx + dy * dy < 30 * 30) {
                r.taken = true;
                spawnParticles(r.x, r.y, 10, 'relic');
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
            p.vy += (p.tone === 'dust' ? 140 : 75) * dt;
            if (p.life >= p.max) particles.splice(i, 1);
        }

        // Enter portal only on an active rightward step into the archway (never from resize clamping)
        if (!warping && player.vx > 0 && player.x > prevX && player.x >= portalX - 14) {
            beginWarp();
        }
    }

    function drawPropSprite(name, worldX, groundY, drawH, opts = {}) {
        const img = images.props;
        const r = PROPS[name];
        if (!img || !img.complete || !img.naturalWidth || !r) return;
        const drawW = drawH * (r.w / r.h);
        const sx = worldX - camX;
        if (sx + drawW / 2 < -24 || sx - drawW / 2 > viewW + 24) return;
        const scaleX = opts.scaleX || 1;
        const scaleY = opts.scaleY || 1;
        ctx.save();
        ctx.translate(sx, groundY);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(img, r.x, r.y, r.w, r.h, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
    }

    function drawBackdrop() {
        const img = images.bg;
        if (img?.complete && img.naturalWidth) {
            // Render one unbroken cinema-wide panoramic slice (cover-fit + gentle parallax pan, zero seams)
            const drawH = GROUND_Y + 12;
            const maxCam = Math.max(0, worldW - viewW);
            const panRange = Math.round(maxCam * 0.16);
            const targetW = viewW + panRange;
            const naturalAspect = img.naturalWidth / img.naturalHeight;
            const targetAspect = targetW / drawH;

            let sx = 0;
            let sy = 0;
            let sw = img.naturalWidth;
            let sh = img.naturalHeight;
            if (targetAspect > naturalAspect) {
                // Wide stage: crop a horizontal panoramic band centered on the coastal cliffs & windmills
                sh = Math.max(160, Math.round(img.naturalWidth / targetAspect));
                sy = Math.round((img.naturalHeight - sh) * 0.42);
            } else {
                // Narrow mobile stage: crop horizontally while keeping full sky-to-cliff height
                sw = Math.round(img.naturalHeight * targetAspect);
                sx = Math.round((img.naturalWidth - sw) * 0.5);
            }
            const panX = maxCam > 0 ? Math.round((camX / maxCam) * panRange) : 0;
            ctx.drawImage(img, sx, sy, sw, sh, -panX, 0, targetW, drawH);
        } else {
            // Warm Ghibli sky fallback while backdrop loads
            const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            sky.addColorStop(0, '#6db0d9');
            sky.addColorStop(0.65, '#b8dfeb');
            sky.addColorStop(1, '#f4ebd2');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, viewW, GROUND_Y + 4);
        }

        // Soft sunlit horizon mist for foreground readability
        const mist = ctx.createLinearGradient(0, GROUND_Y - 38, 0, GROUND_Y + 2);
        mist.addColorStop(0, 'rgba(255, 249, 232, 0)');
        mist.addColorStop(1, 'rgba(255, 247, 224, 0.24)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, GROUND_Y - 38, viewW, 40);
    }

    function drawPainterlyGround() {
        const groundH = WORLD_H - GROUND_Y;

        // 1. Layered warm terracotta/earth gradient base (matching Ghibli cliff stone & soil)
        const soil = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H);
        soil.addColorStop(0, '#8d7355');
        soil.addColorStop(0.28, '#6e523a');
        soil.addColorStop(0.7, '#543c29');
        soil.addColorStop(1, '#3b281b');
        ctx.fillStyle = soil;
        ctx.fillRect(0, GROUND_Y, viewW, groundH + 2);

        // Soft cast shadow beneath the grassy overhang
        const lipShadow = ctx.createLinearGradient(0, GROUND_Y + 4, 0, GROUND_Y + 13);
        lipShadow.addColorStop(0, 'rgba(34, 24, 16, 0.34)');
        lipShadow.addColorStop(1, 'rgba(34, 24, 16, 0)');
        ctx.fillStyle = lipShadow;
        ctx.fillRect(0, GROUND_Y + 4, viewW, 9);

        // 2. Painterly stone wall & packed-earth pebbles (matching Windmill Cliffs stonework)
        const stoneStep = 28;
        const startCol = Math.floor(camX / stoneStep) - 1;
        const endCol = Math.ceil((camX + viewW) / stoneStep) + 1;
        for (let col = startCol; col <= endCol; col += 1) {
            const h1 = hash1(col * 11 + 3);
            const h2 = hash1(col * 17 + 7);
            const h3 = hash1(col * 29 + 13);
            const sx = col * stoneStep - camX;

            // Warm sunlit stone block along upper footpath edge
            const bw = 14 + h1 * 10;
            const bh = 6.5 + h2 * 3;
            const bx = sx + 2 + h3 * 4;
            const by = GROUND_Y + 7 + h2 * 2;
            ctx.fillStyle = h1 > 0.55 ? '#c7b595' : (h1 > 0.25 ? '#b39f7f' : '#9f8c70');
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 2.5);
            ctx.fill();
            // Sunlit top bevel highlight
            ctx.fillStyle = 'rgba(255, 248, 224, 0.25)';
            ctx.fillRect(bx + 1.5, by + 0.8, bw - 3, 1.5);
            ctx.strokeStyle = 'rgba(56, 42, 28, 0.42)';
            ctx.lineWidth = 0.8;
            ctx.stroke();

            // Lower nestled cliff stones
            const lw = 12 + h2 * 11;
            const lh = 6 + h3 * 3.5;
            const lx = sx + 10 + h1 * 8;
            const ly = GROUND_Y + 17 + h1 * 6;
            ctx.fillStyle = h2 > 0.5 ? '#7c6d59' : '#6b5e4c';
            ctx.beginPath();
            ctx.roundRect(lx, ly, lw, lh, 2.5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(38, 26, 17, 0.48)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }

        // 3. Soft painterly meadow turf ribbon along GROUND_Y
        const grassGrad = ctx.createLinearGradient(0, GROUND_Y - 3, 0, GROUND_Y + 7);
        grassGrad.addColorStop(0, '#9bc75a');
        grassGrad.addColorStop(0.5, '#6fa342');
        grassGrad.addColorStop(1, '#4b7830');
        ctx.fillStyle = grassGrad;
        ctx.fillRect(0, GROUND_Y - 2, viewW, 7);

        // Organic overhanging moss tufts, swaying grass blades & wildflowers
        const tuftStep = 18;
        const tStart = Math.floor(camX / tuftStep) - 1;
        const tEnd = Math.ceil((camX + viewW) / tuftStep) + 1;
        for (let col = tStart; col <= tEnd; col += 1) {
            const h1 = hash1(col * 19 + 5);
            const h2 = hash1(col * 23 + 11);
            const tx = col * tuftStep - camX;
            const sway = Math.sin(elapsed * 2.1 + col * 0.7) * 1.1;

            // Irregular soft overhanging moss/grass edge
            ctx.fillStyle = h1 > 0.5 ? '#5b8f38' : '#4f8031';
            ctx.beginPath();
            ctx.ellipse(tx + 5 + h1 * 8, GROUND_Y + 4.8, 7 + h2 * 5, 2.4 + h1 * 1.6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Sunlit grass blades
            ctx.strokeStyle = h1 > 0.45 ? '#add667' : '#80b548';
            ctx.lineWidth = 1.3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tx + 4, GROUND_Y - 1);
            ctx.quadraticCurveTo(tx + 4 + sway, GROUND_Y - 4.5 - h1 * 3, tx + 2.5 + sway * 1.2, GROUND_Y - 5.5 - h2 * 2.5);
            ctx.moveTo(tx + 11, GROUND_Y - 1);
            ctx.quadraticCurveTo(tx + 12 + sway, GROUND_Y - 3.5 - h2 * 2.5, tx + 13 + sway * 1.2, GROUND_Y - 4.8 - h1 * 2.2);
            ctx.stroke();

            // Tiny Ghibli wildflowers
            if (h1 > 0.66) {
                const fx = tx + 8 + sway * 0.85;
                const fy = GROUND_Y - 3.8 - h2 * 3;
                ctx.fillStyle = h2 > 0.66 ? '#fff6cf' : (h2 > 0.33 ? '#f8d35e' : '#f49aa2');
                ctx.beginPath();
                ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Subtle sunlit rim highlight along top of meadow
        ctx.strokeStyle = 'rgba(232, 245, 178, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y - 2);
        ctx.lineTo(viewW, GROUND_Y - 2);
        ctx.stroke();
    }

    function drawGhibliPortal(screenX) {
        if (screenX < -80 || screenX > viewW + 80) return;

        const archW = 54;
        const archH = 74;
        const centerY = GROUND_Y - 32;
        const pulse = 0.28 + 0.14 * Math.sin(elapsed * 3.2);

        // Soft emerald-gold atmospheric halo
        ctx.save();
        const halo = ctx.createRadialGradient(screenX, centerY, 6, screenX, centerY, 54);
        halo.addColorStop(0, `rgba(116, 232, 210, ${pulse + 0.22})`);
        halo.addColorStop(0.55, `rgba(248, 224, 146, ${pulse * 0.45})`);
        halo.addColorStop(1, 'rgba(116, 232, 210, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(screenX, centerY, 54, 0, Math.PI * 2);
        ctx.fill();

        // Swirling spirit-light portal interior
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(screenX - 18, GROUND_Y + 1);
        ctx.lineTo(screenX - 18, GROUND_Y - 40);
        ctx.arc(screenX, GROUND_Y - 40, 18, Math.PI, 0, false);
        ctx.lineTo(screenX + 18, GROUND_Y + 1);
        ctx.closePath();
        ctx.clip();

        const vortex = ctx.createRadialGradient(screenX, centerY, 2, screenX, centerY, 34);
        vortex.addColorStop(0, '#f8fff5');
        vortex.addColorStop(0.4, '#7de6d4');
        vortex.addColorStop(0.8, '#2c939c');
        vortex.addColorStop(1, '#1c4d5e');
        ctx.fillStyle = vortex;
        ctx.fillRect(screenX - 20, GROUND_Y - 62, 40, 64);

        // Gently rotating stardust rings inside archway
        ctx.strokeStyle = 'rgba(255, 248, 214, 0.55)';
        ctx.lineWidth = 1.4;
        for (let r = 0; r < 2; r += 1) {
            ctx.beginPath();
            ctx.arc(
                screenX,
                centerY,
                10 + r * 6,
                elapsed * (1.4 - r * 0.4) + r * 2,
                elapsed * (1.4 - r * 0.4) + r * 2 + Math.PI * 1.15
            );
            ctx.stroke();
        }
        ctx.restore();

        // Hand-painted mossy stone archway frame
        ctx.fillStyle = '#9b9687';
        ctx.strokeStyle = '#3f3830';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(screenX - archW / 2, GROUND_Y + 2);
        ctx.lineTo(screenX - archW / 2, GROUND_Y - 42);
        ctx.arc(screenX, GROUND_Y - 42, archW / 2, Math.PI, 0, false);
        ctx.lineTo(screenX + archW / 2, GROUND_Y + 2);
        ctx.lineTo(screenX + 18, GROUND_Y + 2);
        ctx.lineTo(screenX + 18, GROUND_Y - 40);
        ctx.arc(screenX, GROUND_Y - 40, 18, 0, Math.PI, true);
        ctx.lineTo(screenX - 18, GROUND_Y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Warm sunlit moss patches on arch crown (separate subpaths so they never bridge the opening)
        ctx.fillStyle = '#6ea043';
        [
            [screenX - 13, GROUND_Y - 62, 9, 4.5, -0.35],
            [screenX + 11, GROUND_Y - 64, 7.5, 4, 0.3],
            [screenX - 22, GROUND_Y - 22, 4, 7, 0.1],
        ].forEach(([mx, my, rx, ry, rot]) => {
            ctx.beginPath();
            ctx.ellipse(mx, my, rx, ry, rot, 0, Math.PI * 2);
            ctx.fill();
        });

        // Floating signpost label above portal
        const bob = Math.sin(elapsed * 2.6) * 2;
        ctx.font = '600 9.5px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        const pillW = 78;
        const pillH = 16;
        const pillX = screenX - pillW / 2;
        const pillY = GROUND_Y - archH - 20 + bob;
        ctx.fillStyle = 'rgba(24, 30, 38, 0.78)';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 240, 224, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = '#f8f5ec';
        ctx.fillText('hello_world', screenX, pillY + 11);
        ctx.restore();
    }

    function drawGroundShadow(worldX, radiusX) {
        const sx = worldX - camX;
        if (sx < -40 || sx > viewW + 40) return;
        ctx.save();
        ctx.fillStyle = 'rgba(30, 38, 22, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx, GROUND_Y + 1, radiusX, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function render() {
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, viewW, WORLD_H);

        // 1. Studio Ghibli HD painted backdrop (Windmill Cliffs)
        drawBackdrop();

        // 2. Painterly Ghibli meadow grass & cobblestone ground strip
        drawPainterlyGround();

        // 3. Background interactive lanterns & mossy stone shrine
        lanterns.forEach((l) => {
            const screenX = l.x - camX;
            if (l.lit && screenX > -60 && screenX < viewW + 60) {
                const glowY = GROUND_Y - l.drawH * (l.kind === 'checkpoint' ? 0.68 : 0.62);
                const pulse = 0.24 + 0.08 * Math.sin(elapsed * 4.5 + l.x);
                ctx.save();
                const g = ctx.createRadialGradient(screenX, glowY, 2, screenX, glowY, 34);
                g.addColorStop(0, `rgba(255, 220, 128, ${pulse + 0.26})`);
                g.addColorStop(1, 'rgba(255, 200, 96, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(screenX, glowY, 34, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            drawGroundShadow(l.x, l.kind === 'shrine' ? 14 : 10);
            const spriteName = `${l.kind}_${l.lit ? 'lit' : 'unlit'}`;
            drawPropSprite(spriteName, l.x, GROUND_Y + 2, l.drawH);
        });

        // 4. Companion orange tabby cat near start (reacts gently when hero approaches)
        const catNear = Math.abs(player.x - catX) < 55 && Math.abs(player.vx) > 10;
        const catBob = catNear ? Math.abs(Math.sin(elapsed * 10)) * 2.2 : 0;
        drawGroundShadow(catX, 11);
        drawPropSprite(catNear ? 'cat_walk' : 'cat_idle', catX, GROUND_Y + 2 - catBob, 34);

        // 5. Red-and-cream striped spring canopy with squash-and-stretch bounce
        const bounceSquash = springBounce > 0 ? Math.sin(springBounce * Math.PI * 2) * 0.18 : 0;
        drawGroundShadow(springX, 14);
        drawPropSprite('spring_canopy', springX, GROUND_Y + 2, 42, {
            scaleX: 1 - bounceSquash * 0.6,
            scaleY: 1 + bounceSquash,
        });

        // 6. Destination Studio Ghibli mossy stone portal
        drawGhibliPortal(portalX - camX);

        // 7. Floating glowing Sky Relics
        relics.forEach((r, idx) => {
            if (r.taken) return;
            const bob = Math.sin(elapsed * 3.6 + idx * 1.1) * 3.5;
            const screenX = r.x - camX;
            const screenY = r.y + bob;
            if (screenX > -32 && screenX < viewW + 32) {
                ctx.save();
                const aura = ctx.createRadialGradient(screenX, screenY - 12, 2, screenX, screenY - 12, 18);
                aura.addColorStop(0, 'rgba(138, 240, 232, 0.45)');
                aura.addColorStop(1, 'rgba(138, 240, 232, 0)');
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(screenX, screenY - 12, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            drawPropSprite('sky_relic', r.x, screenY, 26);
        });

        // 8. Studio Ghibli HD Hero sprite (assets/hello_world/side.png, 192x192 cells)
        if (images.side?.complete && images.side.naturalWidth) {
            const clip = CLIPS[player.clip] || CLIPS.idle;
            const rawIdx = Math.floor(player.frameTime * clip.fps);
            const frameSlot = clip.loop
                ? rawIdx % clip.frames.length
                : Math.min(rawIdx, clip.frames.length - 1);
            const frameId = clip.frames[frameSlot];
            const col = frameId % 8;
            const row = Math.floor(frameId / 8);

            const px = player.x - camX;
            const py = player.y;

            // Ground contact shadow
            const heightOff = Math.max(0, GROUND_Y - player.y);
            const shadowScale = Math.max(0.4, 1 - heightOff / 110);
            ctx.save();
            ctx.fillStyle = 'rgba(28, 34, 24, 0.28)';
            ctx.beginPath();
            ctx.ellipse(px, GROUND_Y + 1, 14 * shadowScale, 3.6 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(px, py + 2);
            if (player.facing < 0) ctx.scale(-1, 1);
            const warpShrink = warping ? Math.max(0.2, 1 - warpElapsed / WARP_DURATION) : 1;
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

        // 9. Ambient drifting sunlit pollen / petals
        ctx.save();
        motes.forEach((m) => {
            const mx = (((m.x - elapsed * m.speed) % 1) + 1) % 1 * viewW;
            const my = m.y * GROUND_Y + Math.sin(elapsed * 1.4 + m.phase) * 7;
            ctx.fillStyle = m.warm ? 'rgba(255, 246, 204, 0.65)' : 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.arc(mx, my, m.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();

        // 10. Dust, lantern ember & relic stardust particles
        particles.forEach((p) => {
            const alpha = Math.max(0, 1 - p.life / p.max);
            if (p.tone === 'relic') {
                ctx.fillStyle = `rgba(148, 244, 236, ${alpha})`;
            } else if (p.tone === 'gold') {
                ctx.fillStyle = `rgba(255, 224, 128, ${alpha})`;
            } else {
                ctx.fillStyle = `rgba(240, 232, 212, ${alpha * 0.78})`;
            }
            ctx.beginPath();
            ctx.arc(p.x - camX, p.y, p.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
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

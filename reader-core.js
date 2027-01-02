// reader-core.js - the research reader's pure logic: search scoring, search
// highlighting, summary parsing and citation text. No DOM access, so the same
// file runs in the browser (loaded before blog.js) and under `node --test`.
'use strict';

const readerCore = (() => {
    const isNode = typeof module !== 'undefined' && module.exports;
    // escapeHTML is defined once, in shared.js.
    const esc = isNode ? require('./shared.js').escapeHTML : escapeHTML;

    const tokenize = query => String(query || '').toLowerCase().trim().split(/\s+/).filter(Boolean);

    /**
     * Score one paper against the search terms. Every term must appear as a
     * substring: a title hit counts 2, a tag/PMID/specialty hit 1, a hit found
     * only in the summary 0.
     * @param {{ titleLc: string, hay: string }} post
     * @param {string[]} tokens - lowercased terms
     * @param {string} body - lowercased summary, '' until full text has loaded
     * @returns {number} the score, or -1 when a term is missing
     */
    function scorePost(post, tokens, body = '') {
        let score = 0;
        for (const token of tokens) {
            if (post.titleLc.includes(token)) score += 2;
            else if (post.hay.includes(token)) score += 1;
            else if (!body.includes(token)) return -1;
        }
        return score;
    }

    function highlightText(text, query) {
        const terms = tokenize(query);
        if (!terms.length || !text) return esc(text);
        const pattern = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        return String(text).split(new RegExp(`(${pattern})`, 'gi'))
            .map((part, i) => (i % 2 === 1 ? `<mark class="search-highlight">${esc(part)}</mark>` : esc(part)))
            .join('');
    }

    const SECTION_RULES = [
        ['Objective', /^(?:วัตถุประสงค์|objectives?)/i],
        ['Methods', /^(?:วิธีการ[^:：]{0,30}|methods?)/i],
        ['Results', /^(?:ผลลัพธ์[^:：]{0,50}|ผลวิเคราะห์[^:：]{0,40}|สรุป[^:：]{0,30}|results?(?:\s*(?:&|and)\s*conclusions?)?|conclusions?)/i],
        ['Study design', /^(?:study design|รูปแบบการศึกษา)/i],
        ['Clinical relevance', /^(?:clinical relevance|ความสำคัญทางคลินิก)/i],
    ];

    const SOURCE_LINE_RULE = /^(?:source|citation|ที่มา)\s*\**\s*[:：]/i;
    const GENERIC_TAG = /^(emergency( medicine| department| care| medical)?|medicine|clinical (medicine|practice|research)|research|healthcare|health care|internal medicine)$/i;

    // Escape first, then allow the one piece of markdown the summaries use.
    const inline = text => esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    /**
     * Split an AI summary into headed sections. A line is a heading only when a
     * known label is followed by a colon; any other line continues the section above.
     * @returns {{ title: string, paragraphs: string[] }[]}
     */
    function parseSummary(text) {
        const sections = [];
        String(text || '').split(/\n/).forEach((raw) => {
            const line = raw.trim().replace(/^(?:[-•]\s*|\*\s+)/, '').trim();
            if (!line) return;
            const bare = line.replace(/^\*\*\s*/, '');
            if (SOURCE_LINE_RULE.test(bare)) return;

            for (const [title, pattern] of SECTION_RULES) {
                const m = bare.match(new RegExp(`${pattern.source}\\s*\\**\\s*[:：]\\s*\\**\\s*`, 'i'));
                if (m && m.index === 0) {
                    sections.push({ title, paragraphs: [bare.slice(m[0].length).trim()] });
                    return;
                }
            }
            if (sections.length) sections[sections.length - 1].paragraphs.push(line);
            else sections.push({ title: '', paragraphs: [line] });
        });
        return sections;
    }

    /**
     * Academic citation formatter (Vancouver, APA, BibTeX, Markdown).
     * Uses PubMed bibliographic fields (authors, journal, year, doi) when
     * available and degrades cleanly to title + PMID when any field is absent.
     * @param {{ id: string, title: string, pmid?: string, authors?: string, journal?: string, year?: string, doi?: string }} post
     * @param {'vancouver'|'apa'|'bibtex'|'markdown'} format
     * @param {Date} now - the access date; a parameter so tests are repeatable
     */
    function generateCitation(post, format = 'vancouver', now = new Date()) {
        const url = post.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${post.pmid}/` : `https://ntwkkm.github.io/blog.html?id=${post.id}`;
        const title = String(post.title || '').replace(/\.$/, '');
        const authors = String(post.authors || '').trim().replace(/\.$/, '');
        const journal = String(post.journal || '').trim().replace(/\.$/, '');
        const year = String(post.year || '').trim();
        const doi = String(post.doi || '').trim().replace(/^https?:\/\/doi\.org\//i, '');
        const accessed = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        const key = `pmid${post.pmid || String(post.id || '').slice(0, 8)}`;

        switch (format) {
            case 'apa': {
                const yearPart = `(${year || 'n.d.'}).`;
                const head = authors ? `${authors}. ${yearPart} ${title}.` : `${title}. ${yearPart}`;
                const venue = `${journal || 'PubMed'}.`;
                const pmidPart = post.pmid ? ` PMID ${post.pmid}.` : '';
                const locator = doi ? ` https://doi.org/${doi}` : ` Retrieved ${accessed}, from ${url}`;
                return `${head} ${venue}${pmidPart}${locator}`;
            }
            case 'bibtex': {
                if (journal && year) {
                    const lines = [
                        `@article{${key},`,
                        authors ? `  author = {${authors.replace(/\s+et al\.?$/i, ' and others')}},` : '',
                        `  title = {${title}},`,
                        `  journal = {${journal}},`,
                        `  year = {${year}},`,
                        doi ? `  doi = {${doi}},` : '',
                        post.pmid ? `  pmid = {${post.pmid}},` : '',
                        `  url = {${url}}`,
                        '}',
                    ].filter(Boolean);
                    return lines.join('\n');
                }
                return `@misc{${key},\n  title = {${title}},\n  howpublished = {${journal || 'PubMed'}},\n  note = {${post.pmid ? `PMID: ${post.pmid}. ` : ''}Accessed: ${accessed}},\n  url = {${url}}\n}`;
            }
            case 'markdown': {
                const prefix = [authors ? `${authors}.` : '', year ? `(${year})` : ''].filter(Boolean).join(' ');
                const venue = journal ? `, *${journal}*` : '';
                const pmidTail = post.pmid ? ` (PMID ${post.pmid})` : '';
                const doiTail = doi ? `, doi:${doi}` : '';
                return `${prefix ? `${prefix} ` : ''}[${title}](${url})${venue}${pmidTail}${doiTail}`;
            }
            default: {
                const authorPart = authors ? `${authors}. ` : '';
                const journalPart = journal ? `${journal}. ` : '';
                const yearPart = year ? `${year}. ` : '';
                const doiPart = doi ? `doi:${doi}. ` : '';
                const pmidPart = post.pmid ? `PubMed PMID: ${post.pmid}. ` : '';
                return `${authorPart}${title}. ${journalPart}${yearPart}${doiPart}${pmidPart}Available from: ${url} [cited ${accessed}].`;
            }
        }
    }

    /**
     * Rank related papers for the currently open article.
     * Non-generic tag matches contribute +2 and specialty matches contribute +1.
     * Primary matches (score >= 2) are ordered by score then recency (ts);
     * specialty-only matches (score === 1) backfill up to `limit` by recency.
     * @param {{ id: string, tags?: string[], spec?: number[] }} current
     * @param {Array<{ id: string, tags?: string[], spec?: number[], ts?: number }>} posts
     * @param {number} [limit=5]
     * @returns {Array<{ post: object, score: number, isBackfill: boolean }>}
     */
    function selectRelatedPapers(current, posts, limit = 5) {
        if (!current || !Array.isArray(posts) || limit <= 0) return [];
        const tags = new Set(
            (current.tags || [])
                .map(t => String(t).trim())
                .filter(t => t && !GENERIC_TAG.test(t))
                .map(t => t.toLowerCase())
        );
        const specs = new Set(current.spec || []);
        const primary = [];
        const backfill = [];

        for (const post of posts) {
            if (post.id === current.id) continue;
            let score = 0;
            for (const t of post.tags || []) {
                if (tags.has(String(t).toLowerCase())) score += 2;
            }
            for (const i of post.spec || []) {
                if (specs.has(i)) score += 1;
            }
            if (score >= 2) primary.push({ post, score });
            else if (score === 1) backfill.push({ post, score });
        }

        primary.sort((a, b) => (b.score - a.score) || ((b.post.ts || 0) - (a.post.ts || 0)));
        const selected = primary.slice(0, limit);
        if (selected.length < limit && backfill.length) {
            backfill.sort((a, b) => (b.post.ts || 0) - (a.post.ts || 0));
            selected.push(...backfill.slice(0, limit - selected.length));
        }

        return selected.slice(0, limit).map(({ post, score }) => ({ post, score, isBackfill: score < 2 }));
    }

    return { tokenize, scorePost, highlightText, inline, parseSummary, generateCitation, selectRelatedPapers };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = readerCore;

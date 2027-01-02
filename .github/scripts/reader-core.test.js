// Run with: node --test ".github/scripts/*.test.js"
const test = require('node:test');
const assert = require('node:assert');
const { tokenize, scorePost, highlightText, inline, parseSummary, generateCitation, selectRelatedPapers } = require('../../reader-core.js');

const paper = (title, extra = '') => ({ titleLc: title.toLowerCase(), hay: `${title} ${extra}`.toLowerCase() });

test('every search term must appear; title outranks tag, tag outranks summary', () => {
    const p = paper('Sepsis bundles in the ED', '12345 Infection');
    assert.strictEqual(scorePost(p, tokenize('sepsis')), 2);
    assert.strictEqual(scorePost(p, tokenize('infection')), 1);
    assert.strictEqual(scorePost(p, tokenize('lactate'), 'serum lactate was measured'), 0);
    assert.strictEqual(scorePost(p, tokenize('sepsis lactate')), -1);
    assert.strictEqual(scorePost(p, tokenize('SEPSIS  12345')), 3);
});

test('search matches Thai text as a plain substring', () => {
    assert.strictEqual(scorePost(paper('x'), tokenize('ผู้ป่วย'), 'ศึกษาในผู้ป่วยฉุกเฉิน'), 0);
});

test('highlight wraps matches and escapes everything else', () => {
    assert.strictEqual(highlightText('Sepsis <b>', 'sep'), '<mark class="search-highlight">Sep</mark>sis &lt;b&gt;');
    assert.strictEqual(highlightText('a.b', '.'), 'a<mark class="search-highlight">.</mark>b');
    assert.strictEqual(highlightText('<i>', ''), '&lt;i&gt;');
});

test('inline allows bold and nothing else', () => {
    assert.strictEqual(inline('**HR** 0.8 <script>'), '<strong>HR</strong> 0.8 &lt;script&gt;');
});

test('a summary splits on known labels, in Thai or English', () => {
    const sections = parseSummary([
        '- **วัตถุประสงค์:** เพื่อประเมิน',
        '- **Methods:** RCT',
        'second line of methods',
        '- **Study Design:** Randomized trial',
        '- **Clinical Relevance:** useful',
    ].join('\n'));
    assert.deepStrictEqual(sections.map(s => s.title), ['Objective', 'Methods', 'Study design', 'Clinical relevance']);
    assert.deepStrictEqual(sections[1].paragraphs, ['RCT', 'second line of methods']);
    assert.strictEqual(sections[0].paragraphs[0], 'เพื่อประเมิน');
});

test('a label without a colon is prose, not a heading', () => {
    const sections = parseSummary('Results were mixed across sites.');
    assert.deepStrictEqual(sections, [{ title: '', paragraphs: ['Results were mixed across sites.'] }]);
    assert.deepStrictEqual(parseSummary(''), []);
});

test('citations carry title and PMID only, in each format', () => {
    const post = { id: 'abcdef12-3456', title: 'A trial of X.', pmid: '123' };
    // Local noon: generateCitation formats in local time, so a UTC fixture
    // would read as 12 November on any host west of UTC.
    const now = new Date(2026, 10, 13, 12);
    assert.strictEqual(generateCitation(post, 'vancouver', now),
        'A trial of X. PubMed PMID: 123. Available from: https://pubmed.ncbi.nlm.nih.gov/123/ [cited 13 Nov 2026].');
    assert.strictEqual(generateCitation(post, 'markdown', now), '[A trial of X](https://pubmed.ncbi.nlm.nih.gov/123/) (PMID 123)');
    assert.match(generateCitation(post, 'bibtex', now), /^@misc\{pmid123,\n {2}title = \{A trial of X\},/);
    assert.match(generateCitation(post, 'apa', now), /^A trial of X\. \(n\.d\.\)\. PubMed\. PMID 123\. Retrieved 13 Nov 2026, from /);
    assert.match(generateCitation({ ...post, pmid: '' }, 'vancouver', now), /blog\.html\?id=abcdef12-3456/);
});

test('selectRelatedPapers ranks tag matches ahead of specialty-only and caps at limit', () => {
    const current = { id: 'curr', tags: ['Sepsis', 'ICU'], spec: [1], ts: 100 };
    const posts = [
        current,
        { id: 'spec-only-new', tags: [], spec: [1], ts: 900 },
        { id: 'two-tags', tags: ['sepsis', 'icu'], spec: [], ts: 200 },
        { id: 'one-tag-spec', tags: ['sepsis'], spec: [1], ts: 300 },
        { id: 'one-tag-old', tags: ['icu'], spec: [], ts: 150 },
        { id: 'one-tag-new', tags: ['ICU'], spec: [], ts: 500 },
        { id: 'two-tags-new', tags: ['Sepsis', 'icu'], spec: [], ts: 400 },
        { id: 'two-tags-spec', tags: ['sepsis', 'icu'], spec: [1], ts: 100 },
    ];
    const results = selectRelatedPapers(current, posts, 5);
    assert.strictEqual(results.length, 5);
    assert.deepStrictEqual(
        results.map(r => r.post.id),
        ['two-tags-spec', 'two-tags-new', 'two-tags', 'one-tag-spec', 'one-tag-new']
    );
    assert.ok(results.every(r => r.isBackfill === false));
});

test('selectRelatedPapers backfills with newest same-specialty papers when tag overlap yields fewer than 5', () => {
    const current = { id: 'curr', tags: ['Sepsis'], spec: [2], ts: 100 };
    const posts = [
        current,
        { id: 'tag-hit', tags: ['sepsis'], spec: [], ts: 50 },
        { id: 'spec-1', tags: ['other'], spec: [2], ts: 100 },
        { id: 'spec-2', tags: ['other'], spec: [2], ts: 500 },
        { id: 'spec-3', tags: [], spec: [2], ts: 300 },
        { id: 'spec-4', tags: [], spec: [2], ts: 400 },
        { id: 'spec-5', tags: [], spec: [2], ts: 200 },
        { id: 'unrelated', tags: ['cardio'], spec: [9], ts: 999 },
    ];
    const withTag = selectRelatedPapers(current, posts, 5);
    assert.deepStrictEqual(
        withTag.map(r => ({ id: r.post.id, isBackfill: r.isBackfill })),
        [
            { id: 'tag-hit', isBackfill: false },
            { id: 'spec-2', isBackfill: true },
            { id: 'spec-4', isBackfill: true },
            { id: 'spec-3', isBackfill: true },
            { id: 'spec-5', isBackfill: true },
        ]
    );

    const zeroTag = selectRelatedPapers({ id: 'curr', tags: [], spec: [2] }, posts, 5);
    assert.deepStrictEqual(
        zeroTag.map(r => ({ id: r.post.id, isBackfill: r.isBackfill })),
        [
            { id: 'spec-2', isBackfill: true },
            { id: 'spec-4', isBackfill: true },
            { id: 'spec-3', isBackfill: true },
            { id: 'spec-5', isBackfill: true },
            { id: 'spec-1', isBackfill: true },
        ]
    );
});

test('selectRelatedPapers excludes current.id and returns [] when neither tags nor specialties overlap', () => {
    const current = { id: 'curr', tags: ['Sepsis'], spec: [1] };
    assert.deepStrictEqual(selectRelatedPapers(current, [current], 5), []);
    assert.deepStrictEqual(
        selectRelatedPapers(current, [
            current,
            { id: 'other', tags: ['Stroke'], spec: [3], ts: 500 },
        ], 5),
        []
    );
    assert.deepStrictEqual(selectRelatedPapers(null, [current], 5), []);
    assert.deepStrictEqual(selectRelatedPapers(current, [current], 0), []);
});

test('citations include authors, journal, year and DOI when present, and parseSummary hides embedded Source line', () => {
    const now = new Date(2026, 10, 13, 12);
    const enriched = {
        id: 'id-99',
        title: 'Early norepinephrine in septic shock.',
        pmid: '43261000',
        authors: 'Permpikul C et al.',
        journal: 'Am J Respir Crit Care Med',
        year: '2026',
        doi: '10.1164/rccm.202601-001OC',
    };
    assert.strictEqual(
        generateCitation(enriched, 'vancouver', now),
        'Permpikul C et al. Early norepinephrine in septic shock. Am J Respir Crit Care Med. 2026. doi:10.1164/rccm.202601-001OC. PubMed PMID: 43261000. Available from: https://pubmed.ncbi.nlm.nih.gov/43261000/ [cited 13 Nov 2026].'
    );
    assert.strictEqual(
        generateCitation(enriched, 'apa', now),
        'Permpikul C et al. (2026). Early norepinephrine in septic shock. Am J Respir Crit Care Med. PMID 43261000. https://doi.org/10.1164/rccm.202601-001OC'
    );
    assert.match(generateCitation(enriched, 'bibtex', now), /^@article\{pmid43261000,[\s\S]*author = \{Permpikul C and others\},[\s\S]*journal = \{Am J Respir Crit Care Med\},[\s\S]*year = \{2026\},[\s\S]*doi = \{10\.1164\/rccm\.202601-001OC\}/);
    assert.strictEqual(
        generateCitation(enriched, 'markdown', now),
        'Permpikul C et al. (2026) [Early norepinephrine in septic shock](https://pubmed.ncbi.nlm.nih.gov/43261000/), *Am J Respir Crit Care Med* (PMID 43261000), doi:10.1164/rccm.202601-001OC'
    );

    const sections = parseSummary([
        '- **วัตถุประสงค์:** ประเมินผล',
        '- **Clinical Relevance:** ลด shock',
        '- **Source:** Permpikul C et al. | Am J Respir Crit Care Med (2026) | DOI: 10.1164/rccm.202601-001OC',
    ].join('\n'));
    assert.deepStrictEqual(sections.map(s => s.title), ['Objective', 'Clinical relevance']);
});

test('selectRelatedPapers ignores corpus-wide generic tags like Emergency Medicine', () => {
    const current = { id: 'curr', tags: ['Emergency Medicine', 'Ketamine'], spec: [6], ts: 500 };
    const posts = [
        current,
        { id: 'generic-only', tags: ['Emergency Medicine'], spec: [1], ts: 999 },
        { id: 'specific-hit', tags: ['Emergency', 'Ketamine'], spec: [6], ts: 200 },
    ];
    const results = selectRelatedPapers(current, posts, 5);
    assert.deepStrictEqual(results.map(r => r.post.id), ['specific-hit']);
});

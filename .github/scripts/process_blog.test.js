// Run with: node --test ".github/scripts/*.test.js"
const test = require('node:test');
const assert = require('node:assert');
const { mergeUpdates, dedupe, buildPostIndex, cleanXmlText, extractSourceMeta, ITEMS_PER_FILE, RECENT_CHUNKS } = require('./process_blog');
const { specialtiesOf, designOf, SPECIALTIES, DESIGNS } = require('./taxonomy');

const post = (id, pmid, extra = {}) => ({
    id, name: `Paper ${id}`, property_pmid: pmid, property_tag_1: '', property_tag_2: '', property_tag_3: '',
    property_comment: '', property_last_edited_time: '2026-01-01T00:00:00.000Z', ...extra,
});
const specIds = p => specialtiesOf(p).map(i => SPECIALTIES[i].id);
const designId = p => { const i = designOf(p); return i === -1 ? null : DESIGNS[i].id; };

test('an update replaces the record where it already lives', () => {
    const chunks = [{ number: 1, posts: [post('a', '1'), post('b', '2')] }];
    const stats = mergeUpdates(chunks, [post('a', '1', { name: 'Edited' })]);
    assert.deepStrictEqual(stats, { updated: 1, added: 0, skipped: 0 });
    assert.strictEqual(chunks[0].posts[0].name, 'Edited');
    assert.strictEqual(chunks[0].posts.length, 2);
});

test('a new Notion id with a known PMID is skipped', () => {
    const chunks = [{ number: 1, posts: [post('a', '1')] }];
    const stats = mergeUpdates(chunks, [post('z', '1')]);
    assert.strictEqual(stats.skipped, 1);
    assert.strictEqual(chunks[0].posts.length, 1);
});

test('new posts fill the last chunk, then open the next one', () => {
    const full = Array.from({ length: ITEMS_PER_FILE - 1 }, (_, i) => post(`o${i}`, String(1000 + i)));
    const chunks = [{ number: 1, posts: full }];
    mergeUpdates(chunks, [post('n1', '1'), post('n2', '2')]);
    assert.strictEqual(chunks.length, 2);
    assert.strictEqual(chunks[0].posts.length, ITEMS_PER_FILE);
    assert.deepStrictEqual(chunks[1].posts.map(p => p.id), ['n2']);
});

test('an edit keeps the date the paper first arrived', () => {
    const chunks = [{ number: 1, posts: [post('a', '1')] }];
    mergeUpdates(chunks, [post('n', '2', { property_last_edited_time: '2026-03-01T00:00:00.000Z' })]);
    mergeUpdates(chunks, [
        post('a', '1', { property_last_edited_time: '2026-09-09T00:00:00.000Z' }),
        post('n', '2', { property_last_edited_time: '2026-10-10T00:00:00.000Z' }),
    ]);
    const dates = Object.fromEntries(buildPostIndex(chunks).posts.map(r => [r[0], new Date(r[2]).toISOString().slice(0, 10)]));
    assert.deepStrictEqual(dates, { a: '2026-01-01', n: '2026-03-01' });
});

test('dedupe keeps the newest record of a repeated PMID, across chunks', () => {
    const chunks = [
        { number: 1, posts: [post('old', '7'), post('other', '8')] },
        { number: 2, posts: [post('new', '7', { property_last_edited_time: '2026-06-01T00:00:00.000Z' })] },
    ];
    assert.strictEqual(dedupe(chunks), 1);
    assert.deepStrictEqual(chunks.map(c => c.posts.map(p => p.id)), [['other'], ['new']]);
});

test('dedupe drops a repeated Notion id and leaves records without a PMID alone', () => {
    const chunks = [{ number: 1, posts: [post('a', '1'), post('a', '1'), post('x', ''), post('y', '')] }];
    assert.strictEqual(dedupe(chunks), 1);
    assert.deepStrictEqual(chunks[0].posts.map(p => p.id), ['a', 'x', 'y']);
});

test('dedupe keeps the earliest arrival date on the surviving record', () => {
    // The survivor is the latest edit (June), but the paper first arrived in
    // January through the copy that is dropped; one copy states first_seen.
    const chunks = [
        { number: 1, posts: [post('old', '7', { property_last_edited_time: '2026-03-01T00:00:00.000Z', first_seen: '2026-01-05T00:00:00.000Z' })] },
        { number: 2, posts: [post('new', '7', { property_last_edited_time: '2026-06-01T00:00:00.000Z' })] },
    ];
    assert.strictEqual(dedupe(chunks), 1);
    assert.strictEqual(chunks[1].posts[0].id, 'new');
    assert.strictEqual(chunks[1].posts[0].first_seen, '2026-01-05T00:00:00.000Z');
    const row = buildPostIndex(chunks).posts[0];
    assert.strictEqual(new Date(row[2]).toISOString().slice(0, 10), '2026-01-05');

    // Without first_seen, the earlier edit date of the dropped copy is the arrival.
    const plain = [{ number: 1, posts: [post('a', '8', { property_last_edited_time: '2026-02-01T00:00:00.000Z' }), post('b', '8', { property_last_edited_time: '2026-04-01T00:00:00.000Z' })] }];
    dedupe(plain);
    assert.deepStrictEqual(plain[0].posts.map(p => [p.id, p.first_seen]), [['b', '2026-02-01T00:00:00.000Z']]);
});

test('the index is newest first and records each post\'s chunk', () => {
    const chunks = [
        { number: 1, posts: [post('old', '1')] },
        { number: 2, posts: [post('new', '2', { property_last_edited_time: '2026-06-01T00:00:00.000Z' })] },
    ];
    const index = buildPostIndex(chunks);
    assert.deepStrictEqual(index.posts.map(r => [r[0], r[4]]), [['new', 2], ['old', 1]]);
});

test('specialty comes from tags, ignoring corpus-wide ones', () => {
    assert.deepStrictEqual(specIds(post('a', '1', { property_tag_1: 'Emergency Medicine', property_tag_2: 'Sepsis', property_tag_3: 'Pediatrics' })), ['infect', 'peds']);
    assert.deepStrictEqual(specIds(post('a', '1', { property_tag_1: 'Cardiac Arrest' })), ['resus']);
});

test('the title is used only when no tag maps', () => {
    assert.deepStrictEqual(specIds(post('a', '1', { name: 'Stroke thrombolysis in the ED', property_tag_1: 'Emergency' })), ['neuro']);
});

test('study design is read from the summary line', () => {
    const d = v => designId(post('a', '1', { property_comment: `- Objective: x\n- Study Design: ${v}\n- Clinical Relevance: y` }));
    assert.strictEqual(d('Retrospective cohort study'), 'cohort');
    assert.strictEqual(d('Systematic review and Meta-analysis of RCTs'), 'sr');
    assert.strictEqual(d('Randomized Controlled Trial (RCT)'), 'rct');
    assert.strictEqual(d('Retrospective case-control'), 'case-control');
    assert.strictEqual(d('Case Reports'), 'case');
    assert.strictEqual(d('N/A (Editorial/Case Report)'), null);
    assert.strictEqual(d('ไม่ระบุข้อมูลในบทคัดย่อ'), null);
    assert.strictEqual(designId(post('a', '1')), null);
});

test('with no design line, the title decides, and only when it names a design', () => {
    const t = name => designId(post('a', '1', { name }));
    assert.strictEqual(t('Ketamine for agitation: a systematic review and meta-analysis'), 'sr');
    assert.strictEqual(t('A Randomized Clinical Trial of early vasopressors'), 'rct');
    assert.strictEqual(t('Outcomes in a non-randomized cohort of trauma patients'), 'cohort');
    assert.strictEqual(t('Tension pneumocephalus: a case report'), 'case');
    assert.strictEqual(t('Operationalizing troponin pathways'), null);
    // An empty design line falls back to the title instead of reading the next line.
    assert.strictEqual(designId(post('a', '1', { name: 'A randomized trial of X', property_comment: '- Study Design:\n- Clinical Relevance: useful' })), 'rct');
    // A stated design still wins over the title.
    assert.strictEqual(designId(post('a', '1', { name: 'A systematic review', property_comment: '- Study Design: Cohort study' })), 'cohort');
});

test('the Thai study design label is read like the English one', () => {
    const p = post('a', '1', { property_comment: '- วัตถุประสงค์: x\n- รูปแบบการศึกษา: Retrospective cohort study' });
    assert.strictEqual(designId(p), 'cohort');
});

test('an unreadable listed chunk stops the run before anything is written', () => {
    const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
    const { execFileSync } = require('node:child_process');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
    fs.mkdirSync(path.join(root, 'data/blog'), { recursive: true });
    fs.writeFileSync(path.join(root, 'blog_index.json'), JSON.stringify(['data/blog/research_chunk_1.json']));
    fs.writeFileSync(path.join(root, 'data/blog/research_chunk_1.json'), '[{"id": "a", ');
    assert.throws(() => execFileSync(process.execPath, [path.join(__dirname, 'process_blog.js'), '--reindex'],
        { env: { ...process.env, BLOG_ROOT_DIR: root }, stdio: 'pipe' }));
    assert.strictEqual(fs.existsSync(path.join(root, 'data/blog/index.json')), false);
    fs.rmSync(root, { recursive: true, force: true });
});

test('a corrupt manifest stops the run; an absent one starts empty', () => {
    const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
    const { execFileSync } = require('node:child_process');
    const script = path.join(__dirname, 'process_blog.js');
    const runIn = root => execFileSync(process.execPath, [script, '--reindex'],
        { env: { ...process.env, BLOG_ROOT_DIR: root }, stdio: 'pipe' });

    const bad = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
    fs.mkdirSync(path.join(bad, 'data/blog'), { recursive: true });
    fs.writeFileSync(path.join(bad, 'blog_index.json'), '["data/blog/research_chunk_1.json"');
    const chunk = path.join(bad, 'data/blog/research_chunk_1.json');
    fs.writeFileSync(chunk, '[{"id":"keep"}]');
    assert.throws(() => runIn(bad));
    assert.strictEqual(fs.readFileSync(chunk, 'utf8'), '[{"id":"keep"}]');
    assert.strictEqual(fs.existsSync(path.join(bad, 'data/blog/index.json')), false);

    const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
    runIn(fresh);
    assert.strictEqual(JSON.parse(fs.readFileSync(path.join(fresh, 'data/blog/index.json'), 'utf8')).count, 0);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(fresh, 'data/blog/pmids.json'), 'utf8')), []);

    fs.rmSync(bad, { recursive: true, force: true });
    fs.rmSync(fresh, { recursive: true, force: true });
});

test('extracts bibliographic Source line, strips inline XML tags, and preserves backfilled fields on edit', () => {
    assert.strictEqual(
        cleanXmlText('Re-emergence of <i>Streptococcus pyogenes</i> subtype <i>emm</i>3.93 &amp; outcomes'),
        'Re-emergence of Streptococcus pyogenes subtype emm3.93 & outcomes'
    );

    const parsed = extractSourceMeta(post('s1', '999', {
        property_comment: '- **วัตถุประสงค์:** x\n- **Source:** Smith JA et al. | Ann Emerg Med (2026) | DOI: 10.1016/j.annemergmed.2026.01.005',
    }));
    assert.deepStrictEqual(parsed, {
        authors: 'Smith JA et al.',
        journal: 'Ann Emerg Med',
        year: '2026',
        doi: '10.1016/j.annemergmed.2026.01.005',
    });

    const chunks = [{
        number: 1,
        posts: [post('a', '101', {
            authors: 'Doe J et al.',
            journal: 'Resuscitation',
            year: '2025',
            doi: '10.1016/j.resuscitation.2025.02.001',
        })],
    }];

    // Re-syncing from Notion without a Source line preserves backfilled PubMed metadata
    mergeUpdates(chunks, [post('a', '101', {
        name: 'Updated <i>Title</i>',
        property_comment: '- **วัตถุประสงค์:** updated summary',
    })]);
    assert.strictEqual(chunks[0].posts[0].name, 'Updated Title');
    assert.strictEqual(chunks[0].posts[0].journal, 'Resuscitation');
    assert.strictEqual(chunks[0].posts[0].year, '2025');
    assert.strictEqual(chunks[0].posts[0].authors, 'Doe J et al.');
    assert.strictEqual(chunks[0].posts[0].doi, '10.1016/j.resuscitation.2025.02.001');

    const index = buildPostIndex(chunks);
    assert.strictEqual(index.posts[0][8], 'Resuscitation');
    assert.strictEqual(index.posts[0][9], '2025');
});

test('splits older chunks into archivePosts while keeping full-corpus facet counts in the hot header', () => {
    const chunks = [
        { number: 1, posts: [post('c1', '1', { property_tag_1: 'Sepsis', property_comment: '- Study Design: Cohort study', property_last_edited_time: '2026-01-01T00:00:00.000Z' })] },
        { number: 2, posts: [post('c2', '2', { property_tag_1: 'Stroke', property_comment: '- Study Design: RCT', property_last_edited_time: '2026-02-01T00:00:00.000Z' })] },
        { number: 3, posts: [post('c3', '3', { property_tag_1: 'Sepsis', property_comment: '- Study Design: RCT', property_last_edited_time: '2026-03-01T00:00:00.000Z' })] },
        { number: 4, posts: [post('c4', '4', { property_tag_1: 'Trauma', property_comment: '- Study Design: Cohort study', property_last_edited_time: '2026-04-01T00:00:00.000Z' })] },
    ];
    assert.strictEqual(RECENT_CHUNKS, 3);
    const index = buildPostIndex(chunks, 3);
    assert.strictEqual(index.totalCount, 4);
    assert.strictEqual(index.count, 3);
    assert.strictEqual(index.hasArchive, true);
    assert.deepStrictEqual(index.posts.map(r => r[0]), ['c4', 'c3', 'c2']);
    assert.deepStrictEqual(index.archivePosts.map(r => r[0]), ['c1']);
    const infectIdx = SPECIALTIES.findIndex(s => s.id === 'infect');
    const rctIdx = DESIGNS.findIndex(d => d.id === 'rct');
    const cohortIdx = DESIGNS.findIndex(d => d.id === 'cohort');
    // Full-corpus counts include chunk 1 even though chunk 1 lives in archivePosts
    assert.strictEqual(index.specialtyCounts[infectIdx], 2);
    assert.strictEqual(index.designCounts[rctIdx], 2);
    assert.strictEqual(index.designCounts[cohortIdx], 2);
});

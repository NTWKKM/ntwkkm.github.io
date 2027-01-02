/**
 * One-time / idempotent PubMed metadata backfill for:
 *   1. data/blog/research_chunk_*.json (authors, journal, year, doi + clean XML tags)
 *   2. papers.json (journal, design + clean XML tags)
 *   3. data/blog/index.json & pmids.json (via process_blog.js --reindex)
 *
 * Uses batch POST requests to NCBI E-utilities (180 PMIDs/request, 400ms spacing).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadChunks, extractPmid, cleanXmlText, ITEMS_PER_FILE } = require('./process_blog');
const { DESIGNS, designOf } = require('./taxonomy');

const ROOT_DIR = path.join(__dirname, '../../');
const PAPERS_FILE = path.join(ROOT_DIR, 'papers.json');
const BATCH_SIZE = 180;
const DELAY_MS = 400;

const SHORT_DESIGN_MAP = {
    rct: 'RCT',
    sr: 'Systematic review',
    cohort: 'Cohort',
    'case-control': 'Case-control',
    cross: 'Cross-sectional',
    dx: 'Diagnostic',
    case: 'Case report',
    review: 'Review',
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function inferShortDesignFromPubMed(pubTypesStr, titleStr) {
    const s = `${pubTypesStr} ${titleStr}`.toLowerCase();
    if (/practice guideline|guideline|consensus/.test(s)) return 'Guideline';
    if (/systematic review|meta-analys|umbrella review|scoping review/.test(s)) return 'Systematic review';
    if (/randomized controlled trial|clinical trial|\brct\b|(?<!non-)randomi[sz]ed/.test(s)) return 'RCT';
    if (/case-control/.test(s)) return 'Case-control';
    if (/case reports?\b|case series/.test(s)) return 'Case report';
    if (/cross-sectional|\bsurvey\b/.test(s)) return 'Cross-sectional';
    if (/diagnostic|validation|prediction model|prognostic/.test(s)) return 'Diagnostic';
    if (/cohort|retrospective|prospective|registry|multicenter|observational/.test(s)) return 'Cohort';
    if (/\breview\b/.test(s)) return 'Review';
    return '';
}

function parsePubMedXmlBatch(xmlData) {
    const map = new Map();
    const blocks = String(xmlData || '').split(/<PubmedArticle[\s>]/i).slice(1);

    for (const block of blocks) {
        const medlinePart = block.split(/<\/MedlineCitation>/i)[0] || block;
        const pmidMatch = medlinePart.match(/<PMID[^>]*>(\d+)<\/PMID>/i);
        if (!pmidMatch) continue;
        const pmid = pmidMatch[1].trim();

        const titleMatch = block.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/i);
        const title = cleanXmlText(titleMatch ? titleMatch[1] : '');

        const isoMatch = block.match(/<ISOAbbreviation[^>]*>([\s\S]*?)<\/ISOAbbreviation>/i);
        const fullJMatch = block.match(/<Journal>[\s\S]*?<Title[^>]*>([\s\S]*?)<\/Title>[\s\S]*?<\/Journal>/i);
        const journal = cleanXmlText(isoMatch ? isoMatch[1] : (fullJMatch ? fullJMatch[1] : '')).replace(/\.$/, '');

        const pubDateMatch = block.match(/<JournalIssue[^>]*>[\s\S]*?<PubDate>([\s\S]*?)<\/PubDate>/i);
        const pubDateBlock = pubDateMatch ? pubDateMatch[1] : '';
        const yearMatch = pubDateBlock.match(/<Year[^>]*>(\d{4})<\/Year>/i)
            || pubDateBlock.match(/<MedlineDate[^>]*>[\s\S]*?(\d{4})[\s\S]*?<\/MedlineDate>/i)
            || block.match(/<ArticleDate[^>]*>[\s\S]*?<Year[^>]*>(\d{4})<\/Year>/i);
        const year = yearMatch ? yearMatch[1] : '';

        const authorBlocks = block.match(/<Author[\s>][\s\S]*?<\/Author>/gi) || [];
        const authorNames = [];
        for (const ab of authorBlocks) {
            const last = cleanXmlText((ab.match(/<LastName[^>]*>([\s\S]*?)<\/LastName>/i) || [])[1] || '');
            const init = cleanXmlText((ab.match(/<Initials[^>]*>([\s\S]*?)<\/Initials>/i) || [])[1] || '');
            const coll = cleanXmlText((ab.match(/<CollectiveName[^>]*>([\s\S]*?)<\/CollectiveName>/i) || [])[1] || '');
            if (last) authorNames.push(init ? `${last} ${init}` : last);
            else if (coll) authorNames.push(coll);
        }
        let authors = '';
        if (authorNames.length === 1) authors = authorNames[0];
        else if (authorNames.length === 2) authors = `${authorNames[0]}, ${authorNames[1]}`;
        else if (authorNames.length > 2) authors = `${authorNames[0]} et al.`;

        const bodyNoRefs = block.split(/<ReferenceList/i)[0] || block;
        const doiMatch = bodyNoRefs.match(/<ArticleId\s+IdType="doi"[^>]*>([\s\S]*?)<\/ArticleId>/i);
        const doi = cleanXmlText(doiMatch ? doiMatch[1] : '');

        const pubTypes = [];
        const ptRegex = /<PublicationType[^>]*>([\s\S]*?)<\/PublicationType>/gi;
        let ptMatch;
        while ((ptMatch = ptRegex.exec(block)) !== null) {
            const pt = cleanXmlText(ptMatch[1]);
            if (pt) pubTypes.push(pt);
        }

        map.set(pmid, {
            title,
            journal,
            year,
            authors,
            doi,
            pubTypes: pubTypes.join(', '),
        });
    }
    return map;
}

async function fetchBatchWithRetry(pmids, attempt = 1) {
    const body = new URLSearchParams({
        db: 'pubmed',
        id: pmids.join(','),
        retmode: 'xml',
    });
    const res = await fetch('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    if (!res.ok) {
        if (attempt < 3) {
            await sleep(1500 * attempt);
            return fetchBatchWithRetry(pmids, attempt + 1);
        }
        throw new Error(`PubMed efetch HTTP ${res.status}`);
    }
    return res.text();
}

async function main() {
    const chunks = loadChunks();
    const papers = JSON.parse(fs.readFileSync(PAPERS_FILE, 'utf8'));

    const allPmids = new Set();
    const blogDesignByPmid = new Map();

    chunks.forEach(chunk => chunk.posts.forEach(post => {
        const pmid = extractPmid(post);
        if (pmid) {
            allPmids.add(pmid);
            const dIdx = designOf(post);
            if (dIdx !== -1 && DESIGNS[dIdx]) {
                const shortLabel = SHORT_DESIGN_MAP[DESIGNS[dIdx].id];
                if (shortLabel) blogDesignByPmid.set(pmid, shortLabel);
            }
        }
    }));
    papers.forEach(p => {
        const pmid = String(p.pmid || '').trim();
        if (/^\d+$/.test(pmid)) allPmids.add(pmid);
    });

    const pmidList = Array.from(allPmids);
    console.log(`Fetching PubMed metadata for ${pmidList.length} unique PMIDs in batches of ${BATCH_SIZE}...`);

    const metaByPmid = new Map();
    for (let i = 0; i < pmidList.length; i += BATCH_SIZE) {
        const slice = pmidList.slice(i, i + BATCH_SIZE);
        const xml = await fetchBatchWithRetry(slice);
        const batchMap = parsePubMedXmlBatch(xml);
        batchMap.forEach((v, k) => metaByPmid.set(k, v));
        console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(pmidList.length / BATCH_SIZE)}: resolved ${batchMap.size}/${slice.length} PMIDs`);
        if (i + BATCH_SIZE < pmidList.length) await sleep(DELAY_MS);
    }

    let enrichedBlog = 0;
    chunks.forEach(chunk => {
        let changed = false;
        chunk.posts.forEach(post => {
            if (post.name) {
                const cleaned = cleanXmlText(post.name);
                if (cleaned !== post.name) { post.name = cleaned; changed = true; }
            }
            if (post.property_name) {
                const cleaned = cleanXmlText(post.property_name);
                if (cleaned !== post.property_name) { post.property_name = cleaned; changed = true; }
            }
            const pmid = extractPmid(post);
            const meta = pmid ? metaByPmid.get(pmid) : null;
            if (!meta) return;
            for (const key of ['journal', 'year', 'authors', 'doi']) {
                if (meta[key] && post[key] !== meta[key]) {
                    post[key] = meta[key];
                    changed = true;
                }
            }
            enrichedBlog++;
        });
        if (changed) {
            const file = path.join(ROOT_DIR, `data/blog/research_chunk_${chunk.number}.json`);
            fs.writeFileSync(file, JSON.stringify(chunk.posts, null, 2));
        }
    });

    let enrichedPapers = 0;
    papers.forEach(p => {
        if (p.title) p.title = cleanXmlText(p.title);
        const pmid = String(p.pmid || '').trim();
        const meta = metaByPmid.get(pmid);
        if (meta?.journal) p.journal = meta.journal;
        const design = inferShortDesignFromPubMed(meta?.pubTypes || '', p.title || '') || blogDesignByPmid.get(pmid) || p.design || '';
        if (design) p.design = design;
        if (p.journal || p.design) enrichedPapers++;
    });
    fs.writeFileSync(PAPERS_FILE, `${JSON.stringify(papers, null, 2)}\n`);

    console.log(`Enriched ${enrichedBlog} blog posts and ${enrichedPapers}/${papers.length} papers.json items.`);
    // Rebuild data/blog/index.json and pmids.json
    const { execFileSync } = require('child_process');
    execFileSync(process.execPath, [path.join(__dirname, 'process_blog.js'), '--reindex'], { stdio: 'inherit' });
}

if (require.main === module) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}

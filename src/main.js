import { Actor, log } from 'apify';

const API_URL = 'https://www.federalregister.gov/api/v1/documents.json';

function cleanText(value, maxLen = 0) {
    if (value === null || value === undefined) return '';
    const cleaned = String(value).replace(/\s+/g, ' ').trim();
    if (maxLen > 0 && cleaned.length > maxLen) {
        return `${cleaned.slice(0, maxLen - 1).trim()}…`;
    }
    return cleaned;
}

function isValidIsoDate(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(cleanText(s));
}

async function fetchJsonWithRetry(url, maxRetries = 3) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'b2bdataforge-federal-register-mcp/0.1 (+https://apify.com/b2bdataforge)',
                },
            });
            if (response.status === 429 || response.status >= 500) {
                const waitMs = 1000 * attempt * attempt;
                log.warning(`Federal Register API returned HTTP ${response.status}. Retrying in ${waitMs}ms (${attempt}/${maxRetries}).`);
                await new Promise((r) => setTimeout(r, waitMs));
                continue;
            }
            if (!response.ok) {
                const text = await response.text().catch(() => '');
                throw new Error(`Federal Register API HTTP ${response.status}: ${text.slice(0, 400)}`);
            }
            return await response.json();
        } catch (err) {
            lastError = err;
            if (attempt < maxRetries) {
                await new Promise((r) => setTimeout(r, 800 * attempt));
            }
        }
    }
    throw lastError || new Error('Failed to fetch from Federal Register API after retries.');
}

await Actor.init();

const startedAt = Date.now();
const input = (await Actor.getInput()) || {};

const searchQuery = cleanText(input.searchQuery);
const documentType = cleanText(input.documentType) || 'ALL';
const agencySlug = cleanText(input.agencySlug).toLowerCase();
const dateFrom = isValidIsoDate(input.dateFrom) ? cleanText(input.dateFrom) : '';
const dateTo = isValidIsoDate(input.dateTo) ? cleanText(input.dateTo) : '';
const maxItems = Math.min(Math.max(Number(input.maxItems) || 50, 1), 2000);

log.info('Starting US Federal Register extraction.', {
    searchQuery: searchQuery || null,
    documentType,
    agencySlug: agencySlug || null,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
    maxItems,
});

let page = 1;
let totalSaved = 0;
let totalMatching = 0;
let requestsMade = 0;
const seenDocs = new Set();

while (totalSaved < maxItems) {
    const remaining = maxItems - totalSaved;
    const perPage = Math.min(100, remaining);

    const params = new URLSearchParams();
    params.set('per_page', String(perPage));
    params.set('page', String(page));
    params.set('order', 'newest');
    if (searchQuery) params.set('conditions[term]', searchQuery);
    if (documentType && documentType !== 'ALL') params.append('conditions[type][]', documentType);
    if (agencySlug) params.append('conditions[agencies][]', agencySlug);
    if (dateFrom) params.set('conditions[publication_date][gte]', dateFrom);
    if (dateTo) params.set('conditions[publication_date][lte]', dateTo);

    const requestUrl = `${API_URL}?${params.toString()}`;
    requestsMade += 1;

    const payload = await fetchJsonWithRetry(requestUrl);
    totalMatching = Number(payload?.count || 0);
    const docs = Array.isArray(payload?.results) ? payload.results : [];
    if (docs.length === 0) break;

    const batch = [];
    for (const d of docs) {
        if (totalSaved + batch.length >= maxItems) break;
        const docNum = cleanText(d?.document_number);
        if (!docNum || seenDocs.has(docNum)) continue;
        seenDocs.add(docNum);

        const agencies = Array.isArray(d?.agencies) ? d.agencies : [];
        const agencyNames = agencies.map((a) => cleanText(a?.name || a?.raw_name)).filter(Boolean);
        const primarySlug = cleanText(agencies[0]?.slug) || 'federal-government';
        const title = cleanText(d?.title) || 'Untitled Federal Register Document';
        const htmlUrl = cleanText(d?.html_url) || `https://www.federalregister.gov/d/${encodeURIComponent(docNum)}`;
        const pdfUrl = cleanText(d?.pdf_url) || htmlUrl;
        const summary = cleanText(d?.abstract, 500) || title;

        batch.push({
            documentNumber: docNum,
            title,
            documentType: cleanText(d?.type) || 'Notice',
            agency: agencyNames.length > 0 ? agencyNames.join('; ') : 'US Federal Government',
            publicationDate: cleanText(d?.publication_date) || 'Unknown',
            summary,
            pdfUrl,
            documentUrl: htmlUrl,
            agencySlug: primarySlug,
            allAgencySlugs: agencies.map((a) => cleanText(a?.slug)).filter(Boolean),
            scrapedAt: new Date().toISOString(),
        });
    }

    if (batch.length > 0) {
        await Actor.pushData(batch);
        totalSaved += batch.length;
    }

    const totalPages = Number(payload?.total_pages || 0);
    if (docs.length < perPage || (totalPages > 0 && page >= totalPages)) break;
    page += 1;
}

const metrics = {
    itemsSaved: totalSaved,
    totalMatchingDocuments: totalMatching,
    requestsMade,
    durationMs: Date.now() - startedAt,
    filtersApplied: {
        searchQuery: searchQuery || null,
        documentType,
        agencySlug: agencySlug || null,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
    },
};

await Actor.setValue('RUN_METRICS', metrics);
log.info('US Federal Register extraction completed.', metrics);

await Actor.exit();

/* =========================================================
   BOOK.exe — Camada de acesso à API Open Library
   Docs: https://openlibrary.org/dev/docs/api/search
   ========================================================= */

const API_BASE = 'https://openlibrary.org';
const COVERS_BASE = 'https://covers.openlibrary.org';
const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRIES = 1;
const searchCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

export const PAGE_SIZE = 12;

const SCOPE_TO_TECH = true;
const TECH_SCOPE =
    'subject:("computer science" OR "computer programming" OR programming OR software ' +
    'OR algorithms OR mathematics OR "computer networks" OR "computer security" OR databases)';

const SEARCH_FIELDS = [
    'key', 'title', 'author_name', 'first_publish_year', 'cover_i',
    'subject', 'edition_count', 'has_fulltext', 'ia', 'ebook_access'
].join(',');

const DETAIL_FIELDS = [
    SEARCH_FIELDS, 'publisher', 'number_of_pages_median', 'language'
].join(',');

const WORK_ID_PATTERN = /^OL\d+W$/;

/* ---------- Erros ---------- */

export class ApiError extends Error {
    /** kind: 'timeout' | 'network' | 'http' | 'invalid' */
    constructor(message, { kind = 'network', status = null } = {}) {
        super(message);
        this.name = 'ApiError';
        this.kind = kind;
        this.status = status;
    }
}

const isRetryable = (error) =>
    error.kind === 'timeout' ||
    error.kind === 'network' ||
    (error.kind === 'http' && error.status >= 500);

/* ---------- Requisição base (fetch + async/await) ---------- */

const request = async (url) => {
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) {
                throw new ApiError(`HTTP ${response.status}`, {
                    kind: 'http',
                    status: response.status
                });
            }

            return await response.json();
        } catch (error) {
            if (error instanceof ApiError) {
                lastError = error;
            } else if (error.name === 'AbortError') {
                lastError = new ApiError('Request timed out', { kind: 'timeout' });
            } else if (error instanceof SyntaxError) {
                lastError = new ApiError('Invalid JSON', { kind: 'invalid' });
            } else {
                lastError = new ApiError('Network failure', { kind: 'network' });
            }

            if (!isRetryable(lastError) || attempt === MAX_RETRIES) {
                throw lastError;
            }
        } finally {
            clearTimeout(timer);
        }
    }

    throw lastError;
};

/* ---------- Consulta Solr ---------- */

/** Remove caracteres especiais do Solr digitados pelo usuário. */
export const cleanText = (text = '') =>
    (typeof text === 'string' ? text.slice(0, 200) : '').replace(/[:"()[\]{}^~\\/!]/g, ' ').replace(/\s+/g, ' ').trim();

export const buildSearchQuery = ({
    text = '',
    subjectQuery = '',
    onlyAvailable = false,
    extra = []
} = {}) => {

    const parts = [];
    const cleaned = cleanText(text);

    if (cleaned) {
        const term = cleaned.toLowerCase();
        const programmingQueries = {
            java: '(title:java OR subject:"java (computer program language)")',
            python: '(title:python OR subject:"python (computer program language)")',
            javascript: '(title:javascript OR subject:javascript)',
            kotlin: '(title:kotlin OR subject:kotlin)',
            sql: '(title:sql OR subject:sql)',
            cpp: '(title:"c++" OR subject:"c++")',
            'c++': '(title:"c++" OR subject:"c++")'
        };
        const topicQueries = {
            oop: '(title:"object oriented" OR subject:"object-oriented programming" OR title:oop)',
            concurrency: '(title:concurrency OR subject:concurrency OR title:multithreading)',
            algorithms: '(title:algorithms OR subject:algorithms)',
            collections: '(title:collections OR subject:collections)',
            spring: '(title:spring OR subject:"spring framework")',
            beginner: '(title:beginner OR title:introduction OR title:fundamentals)'
        };
        const words = term.split(/\s+/);
        const language = words[0];
        if (Object.hasOwn(programmingQueries, language)) {
            parts.push(programmingQueries[language]);
            for (const word of words.slice(1)) {
                parts.push(Object.hasOwn(topicQueries, word)
                    ? topicQueries[word]
                    : `(title:"${word}" OR subject:"${word}")`);
            }
        } else {
            const subjectKey = term.replace(/\s+/g, '_');
            parts.push(`(title:"${cleaned}"^5 OR author:"${cleaned}"^3 OR subject_key:"${subjectKey}"^2)`);
        }
    }

    if (subjectQuery) {
        parts.push(`(${subjectQuery})`);
    } else if (SCOPE_TO_TECH) {
        parts.push(TECH_SCOPE);
    }

    if (onlyAvailable) {
        parts.push(
            '(ebook_access:public OR ebook_access:borrowable)'
        );
    }

    parts.push(...extra);

    return parts.join(' AND ');
};

/* ---------- Normalização ---------- */

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const safeText = (value, fallback = '') => typeof value === 'string' ? value : fallback;
const safeList = value => Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
const safeNumber = value => Number.isSafeInteger(value) && value > 0 ? value : null;
const workId = doc => safeText(doc?.key).replace(/^\/works\//, '');
const validDoc = doc => isRecord(doc) && WORK_ID_PATTERN.test(workId(doc));
const validSearch = data => isRecord(data) && Array.isArray(data.docs) && Number.isSafeInteger(data.numFound) && data.numFound >= 0;

const normalizeBook = (doc) => ({
    id: workId(doc),
    title: safeText(doc.title, 'Untitled'),
    authors: safeList(doc.author_name),
    year: safeNumber(doc.first_publish_year),
    coverId: safeNumber(doc.cover_i),
    subjects: safeList(doc.subject),
    editions: safeNumber(doc.edition_count),
    readable: ['public', 'borrowable'].includes(doc.ebook_access),
    archiveId: safeList(doc.ia)[0] ?? null,
    publishers: safeList(doc.publisher),
    pages: safeNumber(doc.number_of_pages_median),
    languages: safeList(doc.language)
});

export const coverUrl = (coverId, size = 'M') =>
    safeNumber(coverId) ? `${COVERS_BASE}/b/id/${coverId}-${['S', 'M', 'L'].includes(size) ? size : 'M'}.jpg?default=false` : '';

/* ---------- Endpoints ---------- */

export const searchBooks = async ({
    query,
    page = 1,
    limit = PAGE_SIZE,
    sort
}) => {

    const params = new URLSearchParams({
        q: query,
        fields: SEARCH_FIELDS,
        limit: String(limit),
        page: String(page)
    });

    if (sort && sort !== 'relevance') {
    params.set('sort', sort);
}

    const url = `${API_BASE}/search.json?${params}`;

    // Verifica se a pesquisa já foi realizada.
    const cached = searchCache.get(url);

    if (
        cached &&
        Date.now() - cached.timestamp < CACHE_DURATION
    ) {
        return cached.data;
    }

    // Consulta a API.
    const data = await request(url);

    if (!validSearch(data)) {
        throw new ApiError('Invalid API response', { kind: 'invalid' });
    }
    const result = {
        total: data.numFound,
        books: data.docs.filter(validDoc).map(normalizeBook)
    };
    if (data.docs.length && !result.books.length) {
        throw new ApiError('Invalid book records', { kind: 'invalid' });
    }
    for (const [key, entry] of searchCache) {
        if (Date.now() - entry.timestamp >= CACHE_DURATION) searchCache.delete(key);
    }
    searchCache.delete(url);
    if (searchCache.size >= MAX_CACHE_ENTRIES) searchCache.delete(searchCache.keys().next().value);

    // Armazena temporariamente o resultado.
    searchCache.set(url, {
        data: result,
        timestamp: Date.now()
    });

    return result;
};

/** Procura o primeiro livro com aquele título (usado em links ?title=...). */
export const findWorkIdByTitle = async (title) => {
    const cleaned = cleanText(title);
    if (!cleaned) return null;

    const { books } = await searchBooks({
        query: `title:"${cleaned}"`,
        limit: 1
    });

    return books[0]?.id ?? null;
};

const cleanDescription = (raw) => {
    const text = typeof raw === 'string' ? raw : safeText(raw?.value);

    return text
        .split(/\r?\n-{3,}/)[0]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim();
};

/** Detalhes de uma obra: junta /works/{id}.json com dados da busca. */
export const getBookDetails = async (id) => {
    if (typeof id !== 'string' || !WORK_ID_PATTERN.test(id)) {
        throw new ApiError('Invalid work id', { kind: 'http', status: 404 });
    }

    const searchParams = new URLSearchParams({
        q: `key:"/works/${id}"`,
        fields: DETAIL_FIELDS,
        limit: '1'
    });

    const [workResult, searchResult] = await Promise.allSettled([
        request(`${API_BASE}/works/${id}.json`),
        request(`${API_BASE}/search.json?${searchParams}`)
    ]);

    if (workResult.status === 'rejected' && searchResult.status === 'rejected') {
        throw workResult.reason;
    }

    const work = workResult.status === 'fulfilled' && isRecord(workResult.value) ? workResult.value : {};
    const doc = searchResult.status === 'fulfilled' && validSearch(searchResult.value)
        ? searchResult.value.docs.find(item => validDoc(item) && workId(item) === id) : null;
    if (!doc && !Object.keys(work).length) {
        throw new ApiError('Invalid API response', { kind: 'invalid' });
    }
    const base = doc ? normalizeBook(doc) : normalizeBook({ key: `/works/${id}` });
    const workCover = Array.isArray(work.covers) ? work.covers.find(value => safeNumber(value)) ?? null : null;

    return {
        ...base,
        id,
        title: safeText(work.title, base.title),
        coverId: base.coverId ?? workCover,
        description: cleanDescription(work.description),
        subjects: Array.isArray(work.subjects) ? safeList(work.subjects) : base.subjects,
        year: base.year ?? (parseInt(safeText(work.first_publish_date), 10) || null)
    };
};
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

export const PAGE_SIZE = 12;

/* Mude para false se quiser buscar em TODO o acervo da Open Library
   (e não só em assuntos de computação / matemática). */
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
    text.replace(/[:"()[\]{}^~\\/!]/g, ' ').replace(/\s+/g, ' ').trim();

export const buildSearchQuery = ({
    text = '',
    subjectQuery = '',
    onlyAvailable = false,
    extra = []
} = {}) => {

    const parts = [];
    const cleaned = cleanText(text);

    if (cleaned) {
        const subjectKey = cleaned
            .toLowerCase()
            .replace(/\s+/g, '_');

        parts.push(
            `(title:"${cleaned}"^5 OR ` +
            `author:"${cleaned}"^3 OR ` +
            `subject_key:"${subjectKey}"^2)`
        );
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

const normalizeBook = (doc) => ({
    id: (doc.key ?? '').replace('/works/', ''),
    title: doc.title ?? 'Untitled',
    authors: doc.author_name ?? [],
    year: doc.first_publish_year ?? null,
    coverId: doc.cover_i ?? null,
    subjects: doc.subject ?? [],
    editions: doc.edition_count ?? null,
    readable: ['public', 'borrowable'].includes(doc.ebook_access),
    archiveId: doc.ia?.[0] ?? null,
    publishers: doc.publisher ?? [],
    pages: doc.number_of_pages_median ?? null,
    languages: doc.language ?? []
});

export const coverUrl = (coverId, size = 'M') =>
    `${COVERS_BASE}/b/id/${coverId}-${size}.jpg?default=false`;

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

    const result = {
        total: data.numFound ?? 0,
        books: (data.docs ?? []).map(normalizeBook)
    };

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
    const text = typeof raw === 'string' ? raw : raw?.value ?? '';

    return text
        .split(/\r?\n-{3,}/)[0]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim();
};

/** Detalhes de uma obra: junta /works/{id}.json com dados da busca. */
export const getBookDetails = async (id) => {
    if (!WORK_ID_PATTERN.test(id)) {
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

    const work = workResult.status === 'fulfilled' ? workResult.value : {};
    const doc = searchResult.status === 'fulfilled' ? searchResult.value.docs?.[0] : null;
    const base = doc ? normalizeBook(doc) : normalizeBook({ key: `/works/${id}` });
    const workCover = work.covers?.find((coverId) => coverId > 0) ?? null;

    return {
        ...base,
        id,
        title: work.title ?? base.title,
        coverId: base.coverId ?? workCover,
        description: cleanDescription(work.description),
        subjects: work.subjects ?? base.subjects,
        year: base.year ?? (parseInt(work.first_publish_date, 10) || null)
    };
};
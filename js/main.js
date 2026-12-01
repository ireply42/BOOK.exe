console.log('BOOK.exe — versão com catálogo manual');

import { searchBooks, buildSearchQuery, getBookDetails, findWorkIdByTitle, coverUrl, PAGE_SIZE } from './api.js';
import { getSubject } from './subjects.js';
import { $, $$, h, createBookCard, showLoading, showError, showEmpty, describeError, formatAuthors, formatNumber } from './ui.js';
import {
    knuthCollection,
    getCatalogBook,
    getCatalogCover
} from './catalog.js';


const params = new URLSearchParams(location.search);
const form = $('#book-search-form');
const input = $('#book-search');
const library = $('#library-results');
const home = $('.home-layout');
const subject = $('#filter-subject');
const available = $('#only-available');
const period = $('#filter-period');
const sort = $('#sort-books');
const set = (id, value) => { const el = $(id); if (el) el.textContent = value; };
let category = params.get('category') || '';
let generation = 0;

function openLibrary() {
    const p = new URLSearchParams();
    if (input?.value.trim()) p.set('q', input.value.trim());
    if (subject?.value) p.set('category', subject.value);
    if (available?.checked) p.set('available', '1');
    location.href = `library.html?${p}`;
}

function loadCollection() {

    if (!library) return;

    set('#catalog-title', 'The Art of Computer Programming');
    set('#books-count', `${knuthCollection.length} books`);
    set('#search-status', 'Donald E. Knuth — Complete volumes published');

    const cards = knuthCollection.map(book => {

        const card = createBookCard({
            ...book,
            subjects: ['Algorithms', 'Computer Science'],
            coverId: null,
            editions: 0,
            readable: false
        });

        card.querySelectorAll('a').forEach(link => {
            link.href = `book.html?catalog=${book.id}`;
        });

        const cover = h('img', {
            src: getCatalogCover(book),
            alt: `Cover of ${book.title}`,
            loading: 'lazy'
        });

        const figure = card.querySelector('figure');

        if (figure) {
            figure.replaceChildren(cover);
        }

        return card;
    });

    library.replaceChildren(...cards);

    library.setAttribute('aria-busy', 'false');

    $('#results-pagination')?.remove();
}

async function loadResults(page = 1) {
    const target = library;
    if (!target) return;
    const current = ++generation;
    target.closest('.search-results-section')?.removeAttribute('hidden');
    showLoading(target, 'Searching Open Library…');
    set('#search-status', 'Searching…');
    set('#library-error', '');
    set('#books-count', 'Loading…');
    $('#results-pagination')?.remove();
    const selected = getSubject(category);
    let query = buildSearchQuery({
    text: input?.value || '',
    subjectQuery: selected?.query || '',
    onlyAvailable: available?.checked || false
});

if (period?.value) {

    const currentYear = new Date().getFullYear();

    const minimumYear =
        currentYear - Number(period.value);

    query = `(${query}) AND publish_year:[${minimumYear} TO ${currentYear}]`;
}
    try {
        const { books, total } = await searchBooks({
    query,
    page,
    sort: sort?.value === 'relevance'
        ? undefined
        : sort?.value || undefined
});
        if (current !== generation) return;
        target.setAttribute('aria-busy', 'false');
        set('#search-status', `${formatNumber(total)} results found.`);
        set('#books-count', `${formatNumber(total)} books found`);
        const searchTerm = input?.value.trim();
        set('#catalog-title',
        searchTerm
        ? `Search results for "${searchTerm}"`
        : selected?.label || 'All books'
        );
        if (!books.length) { showEmpty(target, 'No books found. Try another search.'); return; }
        target.replaceChildren(...books.map(createBookCard));
        const nav = h('div', { id: 'results-pagination', className: 'results-pagination' },
            h('button', { type: 'button', disabled: page === 1, onClick: () => loadResults(page - 1), text: 'Previous' }),
            h('span', { text: `Page ${page}` }),
            h('button', { type: 'button', disabled: page * PAGE_SIZE >= total, onClick: () => loadResults(page + 1), text: 'Next' }));
        target.after(nav);
} catch (error) {

    console.error('Search error:', error);
    console.error('Error status:', error.status);
    console.error('Error kind:', error.kind);
    console.error('Search query:', query);

    if (current !== generation) return;

    showError(target, error, () => loadResults(page));

    set('#search-status', 'Search failed.');
    set('#books-count', 'Unable to load books.');
}
}

form?.addEventListener('submit', event => {
    event.preventDefault();

    if (library) {
        loadResults();
    } else {
        openLibrary();
    }
});
if (library) {
    input.value = params.get('q') || '';
    if (subject && [...subject.options].some(o => o.value === category)) subject.value = category;
    if (available) available.checked = params.get('available') === '1';
    subject?.addEventListener('change', () => { category = subject.value; loadResults(); });
    available?.addEventListener('change', () => loadResults());
    sort?.addEventListener('change', () => loadResults());
    period?.addEventListener('change', () => loadResults());
    if (params.get('collection') === 'taocp') {
    loadCollection();
} else {
    loadResults();
}
}
if ($('.book-page')) {
    subject?.addEventListener('change', openLibrary);
    available?.addEventListener('change', openLibrary);
    loadDetails();
}

function loadCatalogDetails(book) {

    document.title = `${book.title} — BOOK.exe`;

    set('#book-title', book.title);
    set('#book-authors', book.authors.join(', '));
    set('#book-year', book.year);
    set('#book-publisher', book.publisher);
    set('#book-isbn', book.isbn);
    set('#book-description', book.description);

    set(
        '#book-editions',
        `${book.edition} — ${book.editionYear}`
    );

    set(
        '#book-availability-text',
        'Check availability on Open Library.'
    );

    const cover = $('#book-cover');
    const placeholder = $('#book-cover-placeholder');

    cover.onload = () => {
        cover.hidden = false;
        placeholder.hidden = true;
    };

    cover.onerror = () => {
        cover.hidden = true;
        placeholder.hidden = false;
    };

    cover.alt = `Cover of ${book.title}`;
    cover.src = getCatalogCover(book);

    $('#book-source-link').href =
        `https://openlibrary.org/isbn/${book.isbn}`;

    $('#book-subjects').replaceChildren(
        ...[
            'Computer Science',
            'Algorithms',
            'Computer Programming'
        ].map(text => h('li', { text }))
    );

    set('#book-loading-status', '');
}


async function loadDetails() {
    try {
        const catalogId = params.get('catalog');

        console.log('Catalog ID:', catalogId);

        if (catalogId) {
            const book = getCatalogBook(catalogId);
            
            console.log('Catalog book:', book);

            if (book) {
                loadCatalogDetails(book);
            } else {
                set('#book-loading-status', 'Book not found.');
            }

            return;
        }

        let id = params.get('id');

        if (!id && params.get('title')) id = await findWorkIdByTitle(params.get('title'));
        if (!id) { set('#book-loading-status', 'Book not found. Return to the library.'); return; }
        const book = await getBookDetails(id);
        document.title = `${book.title} — BOOK.exe`;
        set('#book-title', book.title);
        set('#book-authors', formatAuthors(book.authors));
        set('#book-year', book.year || 'Unknown');
        set('#book-publisher', book.publishers.slice(0, 3).join(', ') || 'Not provided');
        set('#book-isbn', 'See editions on Open Library');
        set('#book-description', book.description || 'No description available.');
        set('#book-editions', book.editions ? `${book.editions} editions listed on Open Library.` : 'Edition information not available.');
        set('#book-availability-text', book.readable ? 'Public digital edition listed on Open Library.' : 'Digital reading availability not confirmed.');
        $('#book-source-link').href = `https://openlibrary.org/works/${id}`;
        const cover = $('#book-cover');
        const placeholder = $('#book-cover-placeholder');
        if (book.coverId) {
            cover.addEventListener('load', () => { cover.hidden = false; placeholder.hidden = true; }, { once: true });
            cover.addEventListener('error', () => { cover.hidden = true; placeholder.hidden = false; }, { once: true });
            cover.alt = `Cover of ${book.title}`;
            cover.src = coverUrl(book.coverId, 'M');
        }
        $('#book-subjects').replaceChildren(...(book.subjects.length ? book.subjects.slice(0, 20) : ['No subjects listed']).map(text => h('li', { text })));
        set('#book-loading-status', '');
    } catch (error) { set('#book-loading-status', describeError(error)); }
}
if ($('.categories-page') && category) {
    const label = getSubject(category)?.label;
    const group = $$('.category-group').find(el => el.querySelector('summary')?.textContent.trim() === label);
    if (group) { group.open = true; group.scrollIntoView({ block: 'center' }); }
}
if (home) {
    // Os livros da home são uma seleção editorial, não aquisições recentes da API.
    
    const cards = $$('#book-results .book-card');
    (async () => {
        for (const card of cards) {
            const link = card.querySelector('h3 a');
            const title = new URL(link.href).searchParams.get('title');
            if (!title) continue;
            try {
                const { books } = await searchBooks({ query: `title:"${title.replace(/["\\]/g, '')}"`, limit: 1 });
                if (books[0]) card.replaceWith(createBookCard(books[0]));
            } catch { /* Mantém o conteúdo original se a API falhar. */ }
        }
    })();
}
if ($('#content-search-form')) {
    const filter = () => {
        const term = $('#content-search').value.trim().toLowerCase();
        let count = 0;
        $$('.publication-card').forEach(card => { card.hidden = !card.textContent.toLowerCase().includes(term); if (!card.hidden) count++; });
        set('#content-search-status', `${count} publications found.`);
    };
    $('#content-search-form').addEventListener('submit', e => { e.preventDefault(); filter(); });
    $('#content-search').addEventListener('input', filter);
    const type = params.get('type');
    if (type === 'magazines') $('#magazines-title')?.scrollIntoView();
    if (type === 'articles') $('#technical-articles-title')?.scrollIntoView();
}

/* =========================================
   WINDOWS ASSISTANT
   ========================================= */

const assistantBalloon = $('#assistant-balloon');
const assistantClose = $('#assistant-close');
const assistantCharacter = $('#assistant-character');

assistantClose?.addEventListener('click', () => {
    assistantBalloon.hidden = true;
    assistantCharacter.setAttribute('aria-expanded', 'false');
});

assistantCharacter?.addEventListener('click', () => {
    assistantBalloon.hidden = !assistantBalloon.hidden;

    assistantCharacter.setAttribute(
        'aria-expanded',
        String(!assistantBalloon.hidden)
    );
});

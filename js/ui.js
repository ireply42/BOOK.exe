/* =========================================================
   BOOK.exe — Helpers de DOM e componentes de interface
   (tudo via createElement/textContent: sem innerHTML com
   dados da API, evitando XSS)
   ========================================================= */

import { coverUrl } from './api.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const h = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);

    Object.entries(attrs).forEach(([key, value]) => {
        if (value === null || value === undefined || value === false) return;

        if (key === 'className') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key.startsWith('on') && typeof value === 'function') {
            node.addEventListener(key.slice(2).toLowerCase(), value);
        } else node.setAttribute(key, value === true ? '' : value);
    });

    node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
    return node;
};

/* ---------- Estados: loading / erro / vazio ---------- */

export const describeError = (error) => {
    if (error?.kind === 'timeout') return 'The request took too long. Please try again.';
    if (error?.kind === 'invalid') return 'Open Library returned an unexpected response.';
    if (error?.kind === 'http') {
        if (error.status === 404) return 'We could not find what you were looking for.';
        if (error.status === 429) return 'Too many requests. Wait a moment and try again.';
        if (error.status >= 500) return 'Open Library is temporarily unavailable. Please try again soon.';
        return `The request failed (error ${error.status}).`;
    }
    return 'Could not reach Open Library. Check your connection and try again.';
};

export const showLoading = (container, message = 'Loading…') => {
    container.setAttribute('aria-busy', 'true');
    container.replaceChildren(
        h('div', { className: 'loading-state', role: 'status' },
            h('span', { className: 'spinner', 'aria-hidden': 'true' }),
            h('p', { text: message })
        )
    );
};

export const showError = (container, error, onRetry) => {
    container.setAttribute('aria-busy', 'false');
    container.replaceChildren(
        h('div', { className: 'error-state', role: 'alert' },
            h('p', { text: describeError(error) }),
            onRetry ? h('button', { type: 'button', className: 'button', onClick: onRetry, text: 'Try again' }) : null
        )
    );
};

export const showEmpty = (container, message) => {
    container.setAttribute('aria-busy', 'false');
    container.replaceChildren(h('p', { className: 'empty-state', text: message }));
};

/* ---------- Livros ---------- */

export const formatAuthors = (authors = []) => {
    if (!authors.length) return 'Unknown author';
    return authors.length > 3 ? `${authors.slice(0, 3).join(', ')} et al.` : authors.join(', ');
};

const createPlaceholder = () =>
    h('div', { className: 'cover-placeholder', 'aria-hidden': 'true', text: 'NO COVER' });

export const createCover = (book, size = 'M') => {
    const figure = h('figure', { className: 'book-cover' });

    if (!book.coverId) {
        figure.append(createPlaceholder());
        return figure;
    }

    const image = h('img', {
        src: coverUrl(book.coverId, size),
        alt: `Cover of ${book.title}`,
        loading: 'lazy',
        width: 96,
        height: 144
    });

    image.addEventListener('error', () => image.replaceWith(createPlaceholder()), { once: true });
    figure.append(image);
    return figure;
};

const summarizeMeta = (book) => {
    const subjects = book.subjects.filter((subject) => subject.length <= 40).slice(0, 3);
    return [book.year, subjects.join(' / ')].filter(Boolean).join(' · ');
};

export const createBookCard = (book) =>
    h('article', { className: 'book-card' },
        createCover(book),
        h('div', { className: 'book-information' },
            h('h3', {},
                h('a', { href: `book.html?id=${encodeURIComponent(book.id)}`, text: book.title })
            ),
            h('p', { className: 'book-author', text: formatAuthors(book.authors) }),
            summarizeMeta(book) ? h('p', { className: 'book-subject', text: summarizeMeta(book) }) : null,
            book.readable ? h('span', { className: 'book-badge', text: 'Available to read' }) : null
        )
    );

export const formatNumber = (value) => value.toLocaleString('en-US');
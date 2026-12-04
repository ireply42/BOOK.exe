/* BOOK.exe — Local editorial search (no API requests). */
const form = document.querySelector('#content-search-form');
const input = document.querySelector('#content-search');
const status = document.querySelector('#content-search-status');
const sections = [...document.querySelectorAll('.editorial-section')];
const entries = [...document.querySelectorAll('.editorial-card, .editorial-entry')];
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function filterPublications() {
    const terms = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
    let count = 0;
    entries.forEach(entry => {
        const text = normalize(entry.textContent + ' ' + (entry.dataset.topic || ''));
        entry.hidden = !terms.every(term => text.includes(term));
        if (!entry.hidden) count++;
    });
    document.querySelectorAll('.directory-group').forEach(group => {
        group.hidden = !group.querySelector('.editorial-entry:not([hidden])');
    });
    sections.forEach(section => {
        section.hidden = !section.querySelector('.editorial-card:not([hidden]), .editorial-entry:not([hidden])');
    });
    status.textContent = `${count} resources found.`;
    document.querySelector('#editorial-empty').hidden = count !== 0;
}
form.addEventListener('submit', event => {
    event.preventDefault();
    filterPublications();
});
input.addEventListener('input', filterPublications);
filterPublications();

// Optional local covers: keep the text placeholder if an image is absent.
document.querySelectorAll('[data-cover]').forEach(cover => {
    const img = new Image();
    img.alt = '';
    img.addEventListener('load', () => cover.replaceChildren(img), { once: true });
    img.src = cover.dataset.cover;
});

// Existing home links point to these sections.
const type = new URLSearchParams(location.search).get('type');
const destinations = { magazines: 'magazines-title', articles: 'technical-articles-title' };
const destination = Object.hasOwn(destinations, type) ? destinations[type] : null;
if (destination && !location.hash) {
    document.getElementById(destination)?.scrollIntoView();
}

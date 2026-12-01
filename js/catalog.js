export const knuthCollection = [
    {
        id: 'vol1knuth',
        title: 'The Art of Computer Programming, Volume 1: Fundamental Algorithms',
        authors: ['Donald E. Knuth'],
        year: 1968,
        editionYear: 1997,
        edition: 'Third Edition',
        isbn: '9780201896831',
        publisher: 'Addison-Wesley',
        description: 'An introduction to fundamental algorithms, mathematical foundations, information structures and basic computational techniques.'
    },
    {
        id: 'vol2knuth',
        title: 'The Art of Computer Programming, Volume 2: Seminumerical Algorithms',
        authors: ['Donald E. Knuth'],
        year: 1969,
        editionYear: 1997,
        edition: 'Third Edition',
        isbn: '9780201896848',
        publisher: 'Addison-Wesley',
        description: 'A comprehensive study of random numbers and arithmetic algorithms.'
    },
    {
        id: 'vol3knuth',
        title: 'The Art of Computer Programming, Volume 3: Sorting and Searching',
        authors: ['Donald E. Knuth'],
        year: 1973,
        editionYear: 1998,
        edition: 'Second Edition',
        isbn: '9780201896855',
        publisher: 'Addison-Wesley',
        description: 'A detailed study of sorting and searching algorithms.'
    },
    {
        id: 'vol4a',
        title: 'The Art of Computer Programming, Volume 4A: Combinatorial Algorithms, Part 1',
        authors: ['Donald E. Knuth'],
        year: 2011,
        editionYear: 2011,
        edition: 'First Edition',
        isbn: '9780201038040',
        publisher: 'Addison-Wesley',
        description: 'Combinatorial algorithms, Boolean functions and combinatorial generation.'
    },
    {
        id: 'vol4b',
        title: 'The Art of Computer Programming, Volume 4B: Combinatorial Algorithms, Part 2',
        authors: ['Donald E. Knuth'],
        year: 2022,
        editionYear: 2022,
        edition: 'First Edition',
        isbn: '9780201038064',
        publisher: 'Addison-Wesley',
        description: 'Advanced combinatorial algorithms, including backtracking and satisfiability.'
    }
];

export function getCatalogBook(id) {
    return knuthCollection.find(book => book.id === id);
}

export function getCatalogCover(book) {
    return `assets/images/covers/${book.id}.jpg`;
}

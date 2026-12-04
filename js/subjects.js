/* Mapa slug -> rótulo + consulta Solr da Open Library.
   Os slugs são os mesmos usados em categories.html e library.html.
   Ajuste as consultas aqui se alguma categoria retornar poucos resultados. */

export const SUBJECTS = {
    /* Grupos principais */
    'computer-science': { label: 'Computer Science', query: 'subject:"computer science"' },
    'programming': { label: 'Programming', query: 'subject:"computer programming" OR subject:programming' },
    'software-engineering': { label: 'Software Engineering', query: 'subject:"software engineering"' },
    'databases': { label: 'Databases', query: 'subject:database OR subject:databases' },
    'mathematics': { label: 'Mathematics', query: 'subject:mathematics' },
    'networks': { label: 'Networks', query: 'subject:"computer networks"' },
    'security': { label: 'Security', query: 'subject:"computer security"' },
    'systems': { label: 'Systems', query: 'subject:"operating systems" OR subject:compilers OR subject:"computer architecture"' },

    /* Computer Science */
    'algorithms': { label: 'Algorithms', query: 'subject:algorithms' },
    'data-structures': { label: 'Data Structures', query: 'subject:"data structures"' },
    'theory': { label: 'Theory of Computation', query: 'subject:"computational complexity" OR subject:"computable functions" OR subject:"theory of computation"' },
    'complexity': { label: 'Computational Complexity', query: 'subject:"computational complexity"' },

    /* Software Engineering */
    'architecture': { label: 'Software Architecture', query: 'subject:"software architecture"' },
    'design-patterns': { label: 'Design Patterns', query: 'subject:"design patterns"' },
    'requirements': { label: 'Requirements Engineering', query: 'subject:"requirements engineering" OR subject:"software requirements"' },
    'testing': { label: 'Software Testing', query: 'subject:"software testing" OR subject:"computer software testing"' },

   /* ==================================================
   PROGRAMMING
   ================================================== */


/* Java */

'java-fundamentals': {
    label: 'Java — Fundamentals',
    query: 'subject:"java (computer program language)" OR title:"learning java" OR title:"core java" OR title:"head first java"'
},

'java-oop': {
    label: 'Java — Object-Oriented Programming',
    query: '(subject:java OR title:java) AND (subject:"object-oriented programming" OR title:"object-oriented")'
},

'java-collections': {
    label: 'Java — Collections & Generics',
    query: '(subject:java OR title:java) AND (title:collections OR title:generics OR subject:"data structures")'
},

'java-concurrency': {
    label: 'Java — Concurrency & Multithreading',
    query: '(subject:java OR title:java) AND (title:concurrency OR title:multithreading OR title:threads OR subject:"parallel programming")'
},

'jvm': {
    label: 'Java Virtual Machine',
    query: 'title:"java virtual machine" OR title:jvm OR subject:"java virtual machine"'
},

'spring': {
    label: 'Spring Framework',
    query: 'title:"spring framework" OR title:"spring boot" OR title:"spring in action" OR (title:spring AND subject:java)'
},


/* Python */

'python-fundamentals': {
    label: 'Python — Fundamentals',
    query: 'subject:"python (computer program language)" OR title:"learning python" OR title:"python programming"'
},

'python-oop': {
    label: 'Python — Object-Oriented Programming',
    query: '(subject:python OR title:python) AND (subject:"object-oriented programming" OR title:"object-oriented")'
},

'python-data-structures': {
    label: 'Python — Data Structures',
    query: '(subject:python OR title:python) AND (subject:"data structures" OR title:"data structures" OR title:algorithms)'
},

'python-functional': {
    label: 'Python — Functional Programming',
    query: '(subject:python OR title:python) AND (subject:"functional programming" OR title:functional)'
},

'python-web': {
    label: 'Python — Web Development',
    query: 'title:django OR title:"flask web development" OR (title:python AND (title:web OR subject:"web development"))'
},


/* C */

'c-fundamentals': {
    label: 'C — Fundamentals & Procedural Programming',
    query: 'subject:"c (computer program language)" OR title:"c programming language" OR title:"programming in c"'
},

'c-memory': {
    label: 'C — Pointers & Memory Management',
    query: '(subject:"c (computer program language)" OR title:"c programming") AND (title:pointers OR title:memory OR subject:"memory management")'
},

'c-data-structures': {
    label: 'C — Data Structures',
    query: '(subject:"c (computer program language)" OR title:"data structures in c" OR title:"algorithms in c") AND (subject:"data structures" OR title:"data structures" OR title:algorithms)'
},

'c-systems': {
    label: 'C — Systems Programming',
    query: '(subject:"c (computer program language)" AND subject:"systems programming") OR title:"system programming in c" OR title:"linux system programming"'
},


/* C++ */

'cpp-fundamentals': {
    label: 'C++ — Fundamentals',
    query: 'subject:"c++ (computer program language)" OR title:"c++ primer" OR title:"c++ programming"'
},

'cpp-oop': {
    label: 'C++ — Object-Oriented Programming',
    query: '(subject:"c++ (computer program language)" OR title:"c++") AND (subject:"object-oriented programming" OR title:"object-oriented")'
},

'cpp-templates': {
    label: 'C++ — Templates & Generic Programming',
    query: '(subject:"c++ (computer program language)" OR title:"c++") AND (title:templates OR title:generic OR subject:"generic programming")'
},

'cpp-stl': {
    label: 'C++ — Standard Template Library',
    query: 'title:"standard template library" OR (title:"c++" AND title:stl)'
},

'cpp-modern': {
    label: 'Modern C++',
    query: 'title:"modern c++" OR title:"effective modern c++" OR title:"c++17" OR title:"c++20" OR title:"c++23"'
},

'cpp-memory': {
    label: 'C++ — Memory Management',
    query: '(subject:"c++ (computer program language)" OR title:"c++") AND (title:memory OR title:pointers OR subject:"memory management")'
},


/* JavaScript */

'js-fundamentals': {
    label: 'JavaScript — Fundamentals',
    query: 'subject:"javascript (computer program language)" OR title:"learning javascript" OR title:"eloquent javascript" OR title:"javascript the definitive guide"'
},

'js-prototypes': {
    label: 'JavaScript — Objects & Prototypes',
    query: '(subject:javascript OR title:javascript) AND (title:objects OR title:prototypes OR title:"object-oriented" OR subject:"object-oriented programming")'
},

'js-async': {
    label: 'JavaScript — Asynchronous Programming',
    query: '(subject:javascript OR title:javascript) AND (title:asynchronous OR title:async OR title:promises OR title:concurrency)'
},

'js-dom': {
    label: 'JavaScript — DOM & Web APIs',
    query: '(subject:javascript OR title:javascript) AND (title:dom OR title:"document object model" OR title:"web apis" OR title:"web development")'
},

'js-node': {
    label: 'JavaScript — Node.js',
    query: 'title:"node.js" OR title:nodejs OR subject:"node.js"'
},

    /* Databases */
    'sql': { label: 'SQL', query: 'subject:sql' },
    'data-modeling': { label: 'Data Modeling', query: 'subject:"data modeling" OR subject:"database design"' },
    'relational-databases': { label: 'Relational Databases', query: 'subject:"relational databases"' },
    'nosql': { label: 'NoSQL', query: 'subject:nosql' },

    /* Networks */
    'tcp-ip': { label: 'TCP/IP', query: 'subject:"tcp/ip"' },
    'protocols': { label: 'Network Protocols', query: 'subject:"computer network protocols"' },
    'distributed-systems': { label: 'Distributed Systems', query: 'subject:"distributed systems" OR subject:"electronic data processing"' },

    /* Security */
    'cryptography': { label: 'Cryptography', query: 'subject:cryptography' },
    'application-security': { label: 'Application Security', query: 'subject:"computer security" AND subject:software' },
    'network-security': { label: 'Network Security', query: 'subject:"computer networks" AND subject:"security measures"' },

    /* Mathematics */
    'discrete-mathematics': { label: 'Discrete Mathematics', query: 'subject:"discrete mathematics"' },
    'logic': { label: 'Mathematical Logic', query: 'subject:"logic, symbolic and mathematical"' },
    'linear-algebra': { label: 'Linear Algebra', query: 'subject:"algebras, linear" OR subject:"linear algebra"' },
    'statistics': { label: 'Statistics', query: 'subject:statistics' },

    /* Systems */
    'operating-systems': { label: 'Operating Systems', query: 'subject:"operating systems"' },
    'compilers': { label: 'Compilers', query: 'subject:compilers' },
    'computer-architecture': { label: 'Computer Architecture', query: 'subject:"computer architecture"' }
};

export const getSubject = (slug) => Object.hasOwn(SUBJECTS, slug) ? SUBJECTS[slug] : null;
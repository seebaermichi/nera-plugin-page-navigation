import { describe, expect, it } from 'vitest'
import { addPageNav, customNav, siblingNav } from '../src/page-nav.js'
import { doc } from './helpers.js'

const CONFIG = { active_page_nav_class: 'page-nav__link--active' }

const names = (pagesData, href = pagesData[0].meta.href) => siblingNav(pagesData, href).map((item) => item.name)

/** A `warn` that collects, and what it collected. */
function collector() {
    const messages = []
    return { warn: (message) => messages.push(message), messages }
}

describe('siblingNav', () => {
    const pagesData = [
        doc('Page A', '/docs/page-a.html', { position: 2 }),
        doc('Page B', '/docs/page-b.html', { position: 1 }),
        doc('Page C', '/guide/page-c.html'),
    ]

    it('lists the pages of the same directory and marks the current one', () => {
        expect(siblingNav(pagesData, '/docs/page-b.html')).toEqual([
            { current: true, name: 'Page B', position: 0, href: '/docs/page-b.html' },
            { current: false, name: 'Page A', position: 1, href: '/docs/page-a.html' },
        ])
    })

    it('lists a lone page too, the minimum is the caller\'s', () => {
        expect(siblingNav(pagesData, '/guide/page-c.html')).toEqual([
            { current: true, name: 'Page C', position: 0, href: '/guide/page-c.html' },
        ])
    })

    it('keeps subdirectories apart', () => {
        const nested = [
            doc('One', '/a/b/one.html'),
            doc('Two', '/a/b/two.html'),
            doc('Three', '/a/three.html'),
            doc('Index', '/a/index.html'),
        ]

        expect(names(nested, '/a/b/one.html')).toEqual(['One', 'Two'])
        expect(names(nested, '/a/index.html')).toEqual(['Index', 'Three'])
    })

    it('is empty for a page at the site root', () => {
        const root = [doc('Home', '/index.html'), doc('About', '/about.html')]

        expect(siblingNav(root, '/index.html')).toEqual([])
        expect(siblingNav(root, '/about.html')).toEqual([])
    })

    it('is empty for a page without an href', () => {
        expect(siblingNav(pagesData, undefined)).toEqual([])
        expect(siblingNav(pagesData, 5)).toEqual([])
    })

    it('takes the title as it is, also a missing one', () => {
        const untitled = [
            { content: '', meta: { href: '/d/a.html', dirname: '/d' } },
            { content: '', meta: { href: '/d/b.html', dirname: '/d', title: 5 } },
        ]

        expect(names(untitled)).toEqual([undefined, 5])
    })

    describe('ordering', () => {
        // Regression: the fallback position was the index in the unsorted
        // list, so `position: 1` tied with the second unpositioned page and
        // the winner depended on the order of the file system.
        const mixed = [
            doc('W', '/docs/w.html'),
            doc('X', '/docs/x.html', { position: 1 }),
            doc('Y', '/docs/y.html'),
            doc('Z', '/docs/z.html'),
        ]

        it('places pages with a position before those without', () => {
            expect(names(mixed)).toEqual(['X', 'W', 'Y', 'Z'])
        })

        it('gives the same order whatever order the pages come in', () => {
            expect(names([...mixed].reverse(), '/docs/w.html')).toEqual(['X', 'W', 'Y', 'Z'])
        })

        it('treats position: 0 as a position, not as absent', () => {
            const pages = [doc('one', '/docs/one.html', { position: 1 }), doc('zero', '/docs/zero.html', { position: 0 })]

            expect(names(pages)).toEqual(['zero', 'one'])
        })

        it('orders negative and fractional positions as numbers', () => {
            const pages = [
                doc('b', '/docs/b.html', { position: 1.5 }),
                doc('a', '/docs/a.html', { position: 2 }),
                doc('c', '/docs/c.html', { position: -3 }),
            ]

            expect(names(pages)).toEqual(['c', 'b', 'a'])
        })

        it('orders pages with the same position by href', () => {
            const pages = [doc('second', '/docs/t.html', { position: 1 }), doc('first', '/docs/s.html', { position: 1 })]

            expect(names(pages)).toEqual(['first', 'second'])
        })

        it('numbers the entries from 0 after sorting', () => {
            expect(siblingNav(mixed, '/docs/w.html').map((item) => item.position)).toEqual([0, 1, 2, 3])
        })

        // Code units, the same on every machine: capitals before lowercase,
        // `-` before `_`, ASCII before other letters.
        it('orders pages without a position by the code units of their href', () => {
            const files = ['api', 'a_b', 'über', 'Intro', 'a-b', 'a10', 'a2', 'z']
            const pages = files.map((file) => doc(file, `/docs/${file}.html`))

            expect(names(pages)).toEqual(['Intro', 'a-b', 'a10', 'a2', 'a_b', 'api', 'z', 'über'])
        })
    })
})

describe('customNav', () => {
    const WARNING = 'skipping an invalid page_navigation entry on /n.html — each entry must be a mapping with href and name.'

    it('returns the entries as written', () => {
        const entries = [
            { href: '/index.html', name: 'Home' },
            { href: '/contact.html', name: 'Contact', current: true, icon: 'mail' },
            {},
        ]
        const { warn, messages } = collector()

        expect(customNav(entries, '/n.html', { warn })).toEqual(entries)
        expect(messages).toEqual([])
    })

    // Regression: an empty list item is `null` in YAML, reached the template
    // and threw `Cannot read properties of null (reading 'current')`, which
    // ended the whole build.
    it('skips a null entry with a warning that names the page', () => {
        const { warn, messages } = collector()

        expect(customNav([{ href: '/a.html', name: 'A' }, null, { href: '/b.html', name: 'B' }], '/n.html', { warn })).toEqual([
            { href: '/a.html', name: 'A' },
            { href: '/b.html', name: 'B' },
        ])
        expect(messages).toEqual([WARNING])
    })

    it('skips every entry that is no mapping, one warning each', () => {
        const { warn, messages } = collector()
        const entries = ['oops', ['also', 'wrong'], 5, true, new Date('2026-10-01'), { href: '/a.html', name: 'A' }]

        expect(customNav(entries, '/n.html', { warn })).toEqual([{ href: '/a.html', name: 'A' }])
        expect(messages).toEqual([WARNING, WARNING, WARNING, WARNING, WARNING])
    })

    // Regression: a string passed the old length check and the template
    // iterated it character by character.
    it.each([
        ['a string', 'hello'],
        ['a mapping', { a: 1 }],
        ['a number', 5],
        ['true', true],
    ])('has no entries for %s, silently', (label, value) => {
        const { warn, messages } = collector()

        expect(customNav(value, '/n.html', { warn })).toEqual([])
        expect(messages).toEqual([])
    })

    it('works without a warn function', () => {
        expect(customNav([null, { href: '/a.html' }], '/n.html')).toEqual([{ href: '/a.html' }])
    })
})

describe('addPageNav', () => {
    const elementsOf = (pagesData, index = 0) => addPageNav(pagesData, CONFIG)[index].meta.pageNav.elements

    it('writes the class and the entries to every page', () => {
        const pagesData = [doc('A', '/docs/a.html'), doc('B', '/docs/b.html')]

        expect(addPageNav(pagesData, { active_page_nav_class: 'is-current' }).map((page) => page.meta.pageNav)).toEqual([
            {
                activeClass: 'is-current',
                elements: [
                    { current: true, name: 'A', position: 0, href: '/docs/a.html' },
                    { current: false, name: 'B', position: 1, href: '/docs/b.html' },
                ],
            },
            {
                activeClass: 'is-current',
                elements: [
                    { current: false, name: 'A', position: 0, href: '/docs/a.html' },
                    { current: true, name: 'B', position: 1, href: '/docs/b.html' },
                ],
            },
        ])
    })

    it('keeps everything else of a page and does not change the pages it was given', () => {
        const pagesData = [
            { content: '<p>A</p>', meta: { title: 'A', href: '/docs/a.html', dirname: '/docs', lang: 'de' }, extra: 1 },
            doc('B', '/docs/b.html'),
        ]
        const before = structuredClone(pagesData)
        const [first] = addPageNav(pagesData, CONFIG)

        expect(first).toMatchObject({
            content: '<p>A</p>',
            extra: 1,
            meta: { title: 'A', href: '/docs/a.html', dirname: '/docs', lang: 'de' },
        })
        expect(Object.keys(first.meta)).toEqual(['title', 'href', 'dirname', 'lang', 'pageNav'])
        expect(pagesData).toEqual(before)
    })

    it('returns an empty list for no pages', () => {
        expect(addPageNav([], CONFIG)).toEqual([])
    })

    describe('the minimum number of entries', () => {
        it('gives a directory with a single page no entries', () => {
            expect(elementsOf([doc('Only', '/docs/only.html')])).toEqual([])
        })

        it('gives pages at the site root no entries', () => {
            const root = [doc('Home', '/index.html'), doc('About', '/about.html')]

            expect(elementsOf(root, 0)).toEqual([])
            expect(elementsOf(root, 1)).toEqual([])
        })

        // An explicit list needs only one entry: the page asked for it.
        it('keeps a page_navigation with a single entry', () => {
            const pagesData = [doc('S', '/s.html', { page_navigation: [{ href: '/index.html', name: 'Home' }] })]

            expect(elementsOf(pagesData)).toEqual([{ href: '/index.html', name: 'Home' }])
        })
    })

    describe('page_navigation', () => {
        it('replaces the siblings, entries as written', () => {
            const custom = [
                { href: '/index.html', name: 'Home' },
                { href: '/contact.html', name: 'Contact', current: true },
            ]
            const pagesData = [doc('S', '/docs/s.html', { page_navigation: custom }), doc('T', '/docs/t.html')]

            expect(elementsOf(pagesData, 0)).toEqual(custom)
            expect(elementsOf(pagesData, 1).map((item) => item.name)).toEqual(['S', 'T'])
        })

        it('works for a page at the site root', () => {
            const pagesData = [doc('C', '/custom.html', { page_navigation: [{ href: '/a.html', name: 'A' }, { href: '/b.html', name: 'B' }] })]

            expect(elementsOf(pagesData)).toHaveLength(2)
        })

        it.each([
            ['an empty list', []],
            ['a string', 'hello'],
            ['a mapping', { a: 1 }],
            ['true', true],
        ])('given as %s leaves the page without entries, not with its siblings', (label, value) => {
            const pagesData = [doc('S', '/docs/s.html', { page_navigation: value }), doc('T', '/docs/t.html')]

            expect(elementsOf(pagesData)).toEqual([])
        })

        it.each([
            ['empty', null],
            ['false', false],
            ['an empty string', ''],
            ['0', 0],
        ])('given as %s falls back to the siblings', (label, value) => {
            const pagesData = [doc('S', '/docs/s.html', { page_navigation: value }), doc('T', '/docs/t.html')]

            expect(elementsOf(pagesData).map((item) => item.name)).toEqual(['S', 'T'])
        })

        it('passes the warning for a bad entry to warn and keeps the rest', () => {
            const { warn, messages } = collector()
            const pagesData = [doc('N', '/n.html', { page_navigation: [null, { href: '/a.html', name: 'A' }] })]

            expect(addPageNav(pagesData, CONFIG, { warn })[0].meta.pageNav.elements).toEqual([{ href: '/a.html', name: 'A' }])
            expect(messages).toEqual([
                'skipping an invalid page_navigation entry on /n.html — each entry must be a mapping with href and name.',
            ])
        })

        it('leaves no entries when every entry was bad', () => {
            expect(elementsOf([doc('N', '/n.html', { page_navigation: [null, null] })])).toEqual([])
        })
    })
})

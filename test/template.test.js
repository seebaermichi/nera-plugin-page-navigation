import { describe, expect, it } from 'vitest'
import { renderEntry, renderMixin } from './helpers.js'

// The shipped views, rendered from a `meta.pageNav` as the hook writes it.
// Markup and class names are the public contract a site styles against, so
// every expectation is the whole string: these are the bytes 2.5.1 rendered,
// before the views moved from 2 to 4 spaces of indentation.

const pageNav = (elements, activeClass = 'page-nav__link--active') => ({ pageNav: { activeClass, elements } })

const THREE = pageNav([
    { name: 'Home', href: '/index.html', current: false, position: 0 },
    { name: 'About', href: '/about.html', current: true, position: 1 },
    { name: 'Contact', href: '/contact.html', current: false, position: 2 },
])

const LINKS = [
    '<a class="page-nav__link" href="/index.html">Home</a>',
    '<a class="page-nav__link page-nav__link--active" href="/about.html">About</a>',
    '<a class="page-nav__link" href="/contact.html">Contact</a>',
]

const t = (key) => ({ 'Page navigation': 'Seitennavigation' })[key] || key

describe('page-navigation.pug', () => {
    it('renders the plain links in a named <nav>', () => {
        expect(renderEntry({ meta: THREE })).toBe(`<nav class="page-nav" aria-label="Page navigation">${LINKS.join('')}</nav>`)
    })

    it('names the <nav> through t()', () => {
        expect(renderEntry({ meta: THREE, t })).toBe(`<nav class="page-nav" aria-label="Seitennavigation">${LINKS.join('')}</nav>`)
    })

    it('renders nothing without meta.pageNav', () => {
        expect(renderEntry({ meta: {} })).toBe('')
        expect(renderEntry({ meta: { pageNav: null } })).toBe('')
    })

    it('renders nothing without elements', () => {
        expect(renderEntry({ meta: pageNav([]) })).toBe('')
        expect(renderEntry({ meta: { pageNav: { activeClass: 'x' } } })).toBe('')
    })

    // The include is relative to the file, so it resolves in the package and
    // in a site's views/vendor/plugin-page-navigation/ alike.
    it('compiles without a basedir option', () => {
        expect(() => renderEntry({ meta: THREE })).not.toThrow()
    })
})

describe('+simpleNav', () => {
    it('renders the links in a <nav> named "Page navigation"', () => {
        expect(renderMixin('+simpleNav', { meta: THREE })).toBe(
            `<nav class="page-nav" aria-label="Page navigation">${LINKS.join('')}</nav>`,
        )
    })

    it('takes the label from t(), or as its argument', () => {
        expect(renderMixin('+simpleNav', { meta: THREE, t })).toContain('<nav class="page-nav" aria-label="Seitennavigation">')
        expect(renderMixin('+simpleNav(\'Chapters\')', { meta: THREE, t })).toContain(
            '<nav class="page-nav" aria-label="Chapters">',
        )
    })
})

describe('+pipeSeparated', () => {
    it('renders the links with a pipe between them', () => {
        expect(renderMixin('+pipeSeparated', { meta: THREE })).toBe(
            `<nav class="page-nav page-nav--pipe-separated" aria-label="Page navigation">${LINKS.join('&nbsp;|&nbsp;')}</nav>`,
        )
    })

    it('takes the label from t(), or as its argument', () => {
        expect(renderMixin('+pipeSeparated', { meta: THREE, t })).toContain(
            '<nav class="page-nav page-nav--pipe-separated" aria-label="Seitennavigation">',
        )
        expect(renderMixin('+pipeSeparated(\'Chapters\')', { meta: THREE, t })).toContain(
            '<nav class="page-nav page-nav--pipe-separated" aria-label="Chapters">',
        )
    })
})

describe('+linkList', () => {
    it('renders the links as an unnamed list', () => {
        expect(renderMixin('+linkList', { meta: THREE })).toBe(
            `<ul class="page-nav page-nav--list">${LINKS.map((link) => `<li class="page-nav__item">${link}</li>`).join('')}</ul>`,
        )
    })
})

describe('every mixin', () => {
    it('puts the configured class on the current page only', () => {
        expect(renderMixin('+simpleNav', { meta: { pageNav: { ...THREE.pageNav, activeClass: 'is-current' } } })).toBe(
            '<nav class="page-nav" aria-label="Page navigation">' +
                '<a class="page-nav__link" href="/index.html">Home</a>' +
                '<a class="page-nav__link is-current" href="/about.html">About</a>' +
                '<a class="page-nav__link" href="/contact.html">Contact</a>' +
                '</nav>',
        )
    })

    it('escapes the link text and the href', () => {
        const meta = pageNav([{ name: '<b>Docs & more</b>', href: '/a.html?x=1&y="2"' }])

        expect(renderMixin('+linkList', { meta })).toBe(
            '<ul class="page-nav page-nav--list"><li class="page-nav__item">' +
                '<a class="page-nav__link" href="/a.html?x=1&amp;y=&quot;2&quot;">&lt;b&gt;Docs &amp; more&lt;/b&gt;</a>' +
                '</li></ul>',
        )
    })

    it('renders an entry without name or href as an empty link', () => {
        expect(renderMixin('+simpleNav', { meta: pageNav([{}]) })).toBe(
            '<nav class="page-nav" aria-label="Page navigation"><a class="page-nav__link"></a></nav>',
        )
    })
})

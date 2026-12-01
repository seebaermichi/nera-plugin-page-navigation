import fs from 'node:fs'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { $, buildSite, makeSite, readPublic } from '@nera-static/test-utils'
import { ROOT, TEMPLATES, VIEWS } from './helpers.js'

// End to end through core's real pipeline: a throwaway site loads this
// repo's index.js as a local plugin, carries the shipped views under
// views/vendor/plugin-page-navigation/ as `npx nera-page-navigation` puts
// them there, includes the entry template in its layout, and `run()` builds
// it.

const ENTRY = path.join(ROOT, 'index.js')

const VENDOR = Object.fromEntries(
    TEMPLATES.map((file) => [
        `views/vendor/plugin-page-navigation/${file}`,
        fs.readFileSync(path.join(VIEWS, file), 'utf-8'),
    ]),
)

const markdown = (frontmatter, body = 'Text') => ['---', 'layout: layout.pug', ...frontmatter, '---', body, ''].join('\n')

const PAGES = {
    'pages/index.md': markdown(['title: Home']),
    'pages/about.md': markdown(['title: About']),
    'pages/docs/setup.md': markdown(['title: Setup', 'position: 2']),
    'pages/docs/intro.md': markdown(['title: Intro', 'position: 1']),
    'pages/docs/faq.md': markdown(['title: FAQ']),
    'pages/docs/api.md': markdown(['title: API']),
    'pages/guide/only.md': markdown(['title: Only']),
    'pages/de/doku/eins.md': markdown(['title: Eins', 'lang: de']),
    'pages/de/doku/zwei.md': markdown(['title: Zwei', 'lang: de']),
    'pages/custom.md': markdown([
        'title: Custom',
        'page_navigation:',
        '    - href: /index.html',
        '      name: Home',
        '    -',
        '    - href: /custom.html',
        '      name: This page',
        '      current: true',
    ]),
}

const APP = [
    'name: Demo',
    'lang: en',
    'origin: https://example.com/',
    'translations:',
    '    de: { Page navigation: Seitennavigation }',
].join('\n')

const LAYOUT = [
    'doctype html',
    'html',
    '    body',
    '        aside',
    '            include /vendor/plugin-page-navigation/page-navigation',
    '        main!= content',
].join('\n')

/** The links of the page navigation in `html`, as `[href, class, text]`. */
function links(html) {
    const doc = $(html)
    return doc('aside nav.page-nav a')
        .map((_, el) => [[doc(el).attr('href'), doc(el).attr('class'), doc(el).text()]])
        .get()
}

describe('a site without config/page-navigation.yaml', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = makeSite({
            plugins: { 'page-navigation': ENTRY },
            files: { ...VENDOR, ...PAGES, 'config/app.yaml': APP, 'views/layout.pug': LAYOUT },
        })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('warns about the empty page_navigation entry and builds on', () => {
        expect(warnings).toEqual([
            '⚠️ plugin-page-navigation: skipping an invalid page_navigation entry on /custom.html — ' +
                'each entry must be a mapping with href and name.',
        ])
    })

    it('links the pages of a directory: those with a position first, the others by href', () => {
        expect(links(readPublic(root, 'docs/faq.html'))).toEqual([
            ['/docs/intro.html', 'page-nav__link', 'Intro'],
            ['/docs/setup.html', 'page-nav__link', 'Setup'],
            ['/docs/api.html', 'page-nav__link', 'API'],
            ['/docs/faq.html', 'page-nav__link page-nav__link--active', 'FAQ'],
        ])
        expect(links(readPublic(root, 'docs/intro.html'))[0]).toEqual([
            '/docs/intro.html',
            'page-nav__link page-nav__link--active',
            'Intro',
        ])
    })

    it('renders no navigation at the site root and in a directory with one page', () => {
        expect($(readPublic(root, 'index.html'))('aside').children()).toHaveLength(0)
        expect($(readPublic(root, 'about.html'))('aside').children()).toHaveLength(0)
        expect($(readPublic(root, 'guide/only.html'))('aside').children()).toHaveLength(0)
    })

    it('renders a page\'s own page_navigation, with the current entry it marks', () => {
        expect(links(readPublic(root, 'custom.html'))).toEqual([
            ['/index.html', 'page-nav__link', 'Home'],
            ['/custom.html', 'page-nav__link page-nav__link--active', 'This page'],
        ])
    })

    it('names the <nav> through the page language', () => {
        expect($(readPublic(root, 'docs/faq.html'))('aside nav').attr('aria-label')).toBe('Page navigation')
        expect($(readPublic(root, 'de/doku/eins.html'))('aside nav').attr('aria-label')).toBe('Seitennavigation')
    })
})

describe('a site with its own class for the current page', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = makeSite({
            plugins: { 'page-navigation': ENTRY },
            files: {
                ...VENDOR,
                'pages/docs/intro.md': PAGES['pages/docs/intro.md'],
                'pages/docs/setup.md': PAGES['pages/docs/setup.md'],
                'config/app.yaml': APP,
                'config/page-navigation.yaml': 'active_page_nav_class: is-current\n',
                'views/layout.pug': LAYOUT,
            },
        })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds without warnings', () => {
        expect(warnings).toEqual([])
    })

    it('puts that class on the current page\'s link', () => {
        expect(links(readPublic(root, 'docs/setup.html'))).toEqual([
            ['/docs/intro.html', 'page-nav__link', 'Intro'],
            ['/docs/setup.html', 'page-nav__link is-current', 'Setup'],
        ])
    })
})

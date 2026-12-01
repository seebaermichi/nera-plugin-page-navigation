import { beforeEach, describe, expect, it } from 'vitest'
import { captureConsole, useSiteCwd } from '@nera-static/test-utils'
import * as plugin from '../index.js'
import { doc, renderEntry } from './helpers.js'

const DOCS = [
    doc('Page A', '/docs/page-a.html', { position: 2 }),
    doc('Page B', '/docs/page-b.html', { position: 1 }),
    doc('Page C', '/guide/page-c.html'),
]

/** The hook's result for a site whose config/page-navigation.yaml is `yaml` (`null`: no such file). */
function metaFor(yaml, pagesData = DOCS, app = {}) {
    useSiteCwd(yaml === null ? {} : { 'config/page-navigation.yaml': yaml })
    return plugin.getMetaData({ app, pagesData }).map((page) => page.meta)
}

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('plugin hooks', () => {
    it('exports the hook and nothing else', () => {
        expect(Object.keys(plugin)).toEqual(['getMetaData'])
    })

    it('exports a synchronous hook, as core expects', () => {
        expect(plugin.getMetaData.constructor.name).toBe('Function')
    })

    it('returns an empty list when called without pages', () => {
        useSiteCwd()

        expect(plugin.getMetaData()).toEqual([])
        expect(plugin.getMetaData({})).toEqual([])
        expect(plugin.getMetaData({ pagesData: null })).toEqual([])
        expect(plugin.getMetaData({ pagesData: 'pages' })).toEqual([])
    })
})

describe('getMetaData', () => {
    it('writes the pages of the same directory to meta.pageNav, by position', () => {
        const [pageA, pageB, pageC] = metaFor(null)

        expect(pageB.pageNav).toEqual({
            activeClass: 'page-nav__link--active',
            elements: [
                { current: true, name: 'Page B', position: 0, href: '/docs/page-b.html' },
                { current: false, name: 'Page A', position: 1, href: '/docs/page-a.html' },
            ],
        })
        expect(pageA.pageNav.elements.map((item) => item.current)).toEqual([false, true])
        expect(pageC.pageNav).toEqual({ activeClass: 'page-nav__link--active', elements: [] })
        expect(warnings()).toEqual([])
    })

    it('writes a page\'s page_navigation instead, as written', () => {
        const custom = [
            { href: '/index.html', name: 'Home' },
            { href: '/contact.html', name: 'Contact' },
        ]
        const [meta] = metaFor(null, [doc('Custom Page', '/custom.html', { page_navigation: custom })])

        expect(meta.pageNav).toEqual({ activeClass: 'page-nav__link--active', elements: custom })
    })

    it('takes the class for the current page from config/page-navigation.yaml', () => {
        expect(metaFor('active_page_nav_class: is-current\n').map((meta) => meta.pageNav.activeClass)).toEqual([
            'is-current',
            'is-current',
            'is-current',
        ])
        expect(warnings()).toEqual([])
    })

    it('reads the config on every call, not once per process', () => {
        expect(metaFor('active_page_nav_class: one\n')[0].pageNav.activeClass).toBe('one')
        expect(metaFor('active_page_nav_class: two\n')[0].pageNav.activeClass).toBe('two')
    })

    it('reads the file from app.folders.config', () => {
        useSiteCwd({
            'settings/page-navigation.yaml': 'active_page_nav_class: moved\n',
            'config/page-navigation.yaml': 'active_page_nav_class: wrong\n',
        })
        const [page] = plugin.getMetaData({ app: { folders: { config: 'settings' } }, pagesData: DOCS })

        expect(page.meta.pageNav.activeClass).toBe('moved')
    })

    // 2.5.1 read config/ whatever the config folder was. A file left behind
    // there is not found, and a site without the file is no warning.
    it('does not read config/page-navigation.yaml when app.folders.config names another folder', () => {
        useSiteCwd({ 'config/page-navigation.yaml': 'active_page_nav_class: left-behind\n' })
        const [page] = plugin.getMetaData({ app: { folders: { config: 'settings' } }, pagesData: DOCS })

        expect(page.meta.pageNav.activeClass).toBe('page-nav__link--active')
        expect(warnings()).toEqual([])
    })

    it('keeps the content and every other meta key, and does not change the pages it was given', () => {
        const pagesData = [doc('A', '/docs/a.html', { lang: 'de', tags: ['x'] }), doc('B', '/docs/b.html')]
        const before = structuredClone(pagesData)
        useSiteCwd()
        const [first] = plugin.getMetaData({ pagesData })

        expect(first.content).toBe('<h1>A</h1>')
        expect(first.meta).toMatchObject({ title: 'A', href: '/docs/a.html', dirname: '/docs', lang: 'de', tags: ['x'] })
        expect(pagesData).toEqual(before)
    })

    it('warns through the plugin logger about the config and about a bad entry', () => {
        const pagesData = [doc('N', '/n.html', { page_navigation: [{ href: '/a.html', name: 'A' }, null] })]
        const [meta] = metaFor('active_class: x\nactive_page_nav_class: 5\n', pagesData)

        expect(meta.pageNav).toEqual({ activeClass: 'page-nav__link--active', elements: [{ href: '/a.html', name: 'A' }] })
        expect(warnings()).toEqual([
            '⚠️ plugin-page-navigation: config/page-navigation.yaml: ignoring unknown key "active_class"',
            '⚠️ plugin-page-navigation: config/page-navigation.yaml: ' +
                'invalid active_page_nav_class 5, using "page-nav__link--active"',
            '⚠️ plugin-page-navigation: skipping an invalid page_navigation entry on /n.html — ' +
                'each entry must be a mapping with href and name.',
        ])
    })

    it('warns about the config once per build, not once per page', () => {
        metaFor('active_class: x\n')

        expect(warnings()).toHaveLength(1)
    })

    // The chain a build runs: frontmatter → getMetaData → template.
    it('gives the template what it renders, a null entry included', () => {
        const pagesData = [doc('N', '/n.html', { page_navigation: [{ href: '/a.html', name: 'A', current: true }, null] })]
        const [meta] = metaFor('active_page_nav_class: is-current\n', pagesData)

        expect(renderEntry({ meta })).toBe(
            '<nav class="page-nav" aria-label="Page navigation"><a class="page-nav__link is-current" href="/a.html">A</a></nav>',
        )
    })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { createLogger } from '@nera-static/plugin-utils/log'
import { captureConsole, tempDir, writeFiles } from '@nera-static/test-utils'
import { defaults, loadConfig, normalizeConfig } from '../src/config.js'

// The plugin's own logger, so the warnings read exactly as a build prints them.
const { warn } = createLogger('plugin-page-navigation')
const normalize = (raw) => normalizeConfig(raw, { warn })

const PREFIX = '⚠️ plugin-page-navigation: config/page-navigation.yaml: '

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('normalizeConfig', () => {
    it('returns the defaults for an empty or missing config', () => {
        expect(normalize({})).toEqual(defaults())
        expect(normalize(null)).toEqual(defaults())
        expect(normalize(undefined)).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    // Regression: without a default in code, a site with no config file got
    // `activeClass: undefined` and the active state disappeared.
    it('defaults to the class the README documents', () => {
        expect(defaults()).toEqual({ active_page_nav_class: 'page-nav__link--active' })
    })

    it('takes another class for the current page, also several', () => {
        expect(normalize({ active_page_nav_class: 'is-current' })).toEqual({ active_page_nav_class: 'is-current' })
        expect(normalize({ active_page_nav_class: 'is-current bold' })).toEqual({ active_page_nav_class: 'is-current bold' })
        expect(warnings()).toEqual([])
    })

    it('trims the class', () => {
        expect(normalize({ active_page_nav_class: ' is-current ' })).toEqual({ active_page_nav_class: 'is-current' })
        expect(warnings()).toEqual([])
    })

    it('treats a key that is present but empty like an absent one', () => {
        expect(normalize({ active_page_nav_class: null })).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('warns about a class that is no text and keeps the default', () => {
        for (const value of [5, true, false, 0, '', '  ', ['a', 'b'], { a: 1 }]) {
            expect(normalize({ active_page_nav_class: value })).toEqual(defaults())
        }
        expect(warnings()).toEqual(
            ['5', 'true', 'false', '0', '""', '"  "', '["a","b"]', '{"a":1}'].map(
                (shown) => `${PREFIX}invalid active_page_nav_class ${shown}, using "page-nav__link--active"`,
            ),
        )
    })

    it('warns about an unknown key and ignores it', () => {
        expect(normalize({ active_class: 'x', constructor: 'y', active_page_nav_class: 'z' })).toEqual({
            active_page_nav_class: 'z',
        })
        expect(warnings()).toEqual([
            `${PREFIX}ignoring unknown key "active_class"`,
            `${PREFIX}ignoring unknown key "constructor"`,
        ])
    })

    it('warns about a file whose top level is no mapping and uses the defaults', () => {
        expect(normalize(['a'])).toEqual(defaults())
        expect(normalize('abc')).toEqual(defaults())
        expect(warnings()).toEqual([
            `${PREFIX}expected a mapping at the top level, using defaults`,
            `${PREFIX}expected a mapping at the top level, using defaults`,
        ])
    })

    it('hands out a fresh copy of the defaults every time', () => {
        const first = defaults()
        first.active_page_nav_class = 'changed'

        expect(defaults().active_page_nav_class).toBe('page-nav__link--active')
        expect(normalize({}).active_page_nav_class).toBe('page-nav__link--active')
    })
})

describe('loadConfig', () => {
    const site = (files) => writeFiles(tempDir('page-navigation-config-'), files)

    it('reads config/page-navigation.yaml below cwd', () => {
        const cwd = site({ 'config/page-navigation.yaml': 'active_page_nav_class: is-current\n' })

        expect(loadConfig({ cwd, warn })).toEqual({ active_page_nav_class: 'is-current' })
        expect(warnings()).toEqual([])
    })

    it.each([
        ['is missing', {}],
        ['is empty', { 'config/page-navigation.yaml': '' }],
        ['holds only comments', { 'config/page-navigation.yaml': '# active_page_nav_class: is-current\n' }],
    ])('returns the defaults, silently, when the file %s', (label, files) => {
        expect(loadConfig({ cwd: site(files), warn })).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('reads the file from app.folders.config, and only from there', () => {
        const cwd = site({
            'settings/page-navigation.yaml': 'active_page_nav_class: moved\n',
            'config/page-navigation.yaml': 'active_page_nav_class: left-behind\n',
        })

        expect(loadConfig({ cwd, app: { folders: { config: 'settings' } }, warn })).toEqual({ active_page_nav_class: 'moved' })
        expect(loadConfig({ cwd, app: { folders: { config: 'other' } }, warn })).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('throws on YAML that does not parse, so the build stops', () => {
        const cwd = site({ 'config/page-navigation.yaml': 'active_page_nav_class: [unclosed\n' })

        expect(() => loadConfig({ cwd, warn })).toThrow()
    })
})

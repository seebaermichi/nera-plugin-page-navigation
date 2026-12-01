// What the plugin writes to every page: `meta.pageNav`, the navigation the
// shipped mixins render. Its entries are the page's own `page_navigation`
// list when the frontmatter has one, else the pages of the same directory.
import path from 'node:path'
import { byHref } from '@nera-static/plugin-utils/sort'
import { isPlainObject } from '@nera-static/plugin-utils/values'

// A derived navigation needs two pages: a lone page that links to nothing
// but itself is noise. A `page_navigation` list needs only one entry, the
// page asked for it.
const MIN_SIBLINGS = 2
const MIN_CUSTOM = 1

// Pages with a `position` come first, ordered by it; the others follow by
// href. The href decides because the order core hands the pages over in is
// the file system's, which is not the same on every machine.
function byPositionThenHref(a, b) {
    const aHas = a.explicitPosition !== null
    const bHas = b.explicitPosition !== null

    if (aHas !== bHas) return aHas ? -1 : 1
    if (aHas && bHas && a.explicitPosition !== b.explicitPosition) return a.explicitPosition - b.explicitPosition
    return byHref(a, b)
}

/**
 * The pages in the directory of the page at `currentHref`, that page
 * included, in navigation order. Empty for a page at the site root, which
 * would link to every top-level page, and for a page without an href.
 *
 * @param {Array<{ meta: object }>} pagesData every page of the build
 * @param {unknown} currentHref the `meta.href` of the page the navigation is for
 * @returns {Array<{ current: boolean, name: unknown, position: number, href: unknown }>}
 *   `position` is the entry's index in the list, not the frontmatter value
 */
export function siblingNav(pagesData, currentHref) {
    if (typeof currentHref !== 'string') return []
    const currentDir = path.dirname(currentHref)
    if (currentDir === '/') return []

    return pagesData
        .filter(({ meta }) => meta.dirname === currentDir)
        .map(({ meta }) => ({
            current: meta.href === currentHref,
            name: meta.title,
            // `?? null`, not a truthiness test: `position: 0` is a position.
            explicitPosition: meta.position ?? null,
            href: meta.href,
        }))
        .sort(byPositionThenHref)
        .map(({ current, name, href }, index) => ({ current, name, position: index, href }))
}

/**
 * The entries of a page's `page_navigation` as the templates can render
 * them: each a mapping, because a mixin reads `item.href`, `item.name` and
 * `item.current` off it. An empty list item is `null` in YAML and would
 * throw there; it is skipped with a warning. Anything but a list has no
 * entries.
 *
 * @param {unknown} value the frontmatter value
 * @param {unknown} href the page's href, for the warning
 * @param {{ warn?: (message: string) => void }} [options] where warnings go
 * @returns {object[]} the entries as written
 */
export function customNav(value, href, { warn = () => {} } = {}) {
    if (!Array.isArray(value)) return []

    return value.filter((item) => {
        if (isPlainObject(item)) return true
        warn(
            `skipping an invalid page_navigation entry on ${href} — ` +
                'each entry must be a mapping with href and name.',
        )
        return false
    })
}

/**
 * Every page with its `meta.pageNav`: the class for the current page's link
 * and the entries, an empty list when there is nothing to render.
 *
 * @param {Array<{ meta: object }>} pagesData every page of the build
 * @param {{ active_page_nav_class: string }} config the normalized config
 * @param {{ warn?: (message: string) => void }} [options] where warnings go
 * @returns {Array<{ meta: object }>} new page objects, the given ones untouched
 */
export function addPageNav(pagesData, config, { warn } = {}) {
    return pagesData.map((page) => {
        const { meta } = page
        const isCustom = Boolean(meta.page_navigation)
        const entries = isCustom
            ? customNav(meta.page_navigation, meta.href, { warn })
            : siblingNav(pagesData, meta.href)
        const elements = entries.length >= (isCustom ? MIN_CUSTOM : MIN_SIBLINGS) ? entries : []

        return { ...page, meta: { ...meta, pageNav: { activeClass: config.active_page_nav_class, elements } } }
    })
}

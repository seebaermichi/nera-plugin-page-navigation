// @nera-static/plugin-page-navigation — a navigation between the pages of a
// directory.
//
// `getMetaData` reads config/page-navigation.yaml from the site (one optional
// key, the class for the current page's link) and writes `meta.pageNav` to
// every page: the pages of the same directory, or the entries the page lists
// under `page_navigation` in its frontmatter. The shipped template and mixins
// render it. The hook is synchronous; the work lives in src/.
import { createLogger } from '@nera-static/plugin-utils/log'
import { loadConfig } from './src/config.js'
import { addPageNav } from './src/page-nav.js'

const log = createLogger('plugin-page-navigation')

/**
 * Adds `meta.pageNav` to every page, keeping everything else of the page.
 *
 * @param {{ app?: object, pagesData?: Array<{ content: string, meta: object }> }} [data]
 * @returns {Array<{ content: string, meta: object }>}
 */
export function getMetaData({ app = {}, pagesData = [] } = {}) {
    if (!Array.isArray(pagesData)) return []

    const config = loadConfig({ app, warn: log.warn })
    return addPageNav(pagesData, config, { warn: log.warn })
}

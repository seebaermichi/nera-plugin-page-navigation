import path from 'node:path'
import pug from 'pug'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const VIEWS = path.join(ROOT, 'views')

/** Every file the plugin ships under views/, relative to it. */
export const TEMPLATES = ['helper/mixins.pug', 'helper/setup.pug', 'page-navigation.pug']

/**
 * The entry template, rendered as shipped.
 *
 * @param {object} locals `meta` and whatever else the template reads
 * @returns {string}
 */
export function renderEntry(locals) {
    return pug.renderFile(path.join(VIEWS, 'page-navigation.pug'), locals)
}

/**
 * One mixin call (`+linkList`, `+simpleNav('Chapters')`), rendered as if it
 * stood in a file in views/, so `include helper/mixins` resolves to the
 * shipped file.
 *
 * @param {string} call
 * @param {object} locals `meta` and whatever else the mixin reads
 * @returns {string}
 */
export function renderMixin(call, locals) {
    return pug.render(`include helper/mixins\n${call}`, { filename: path.join(VIEWS, 'inline.pug'), ...locals })
}

/**
 * One entry of `pagesData` as core hands it to the hook, in the directory
 * its href names.
 *
 * @param {string} title
 * @param {string} href
 * @param {object} [meta] more frontmatter, such as `position` or `page_navigation`
 * @returns {{ content: string, meta: object }}
 */
export function doc(title, href, meta = {}) {
    return { content: `<h1>${title}</h1>`, meta: { title, href, dirname: path.posix.dirname(href), ...meta } }
}

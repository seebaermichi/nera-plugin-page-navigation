# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.6.0] - 2026-12-01

For a site whose `config/page-navigation.yaml` holds a class name or does not exist, no action is needed on upgrade: the markup the template and the three mixins render is the same as in 2.5.1, and templates published before keep working unchanged. Three cases need a look, each described below:

-   a build whose config folder is not `config/` (under Added),
-   a directory whose file names hold capitals, underscores or non-ASCII letters, with pages that have no `position` or share one (under Changed),
-   an `active_page_nav_class` that is no text, or only spaces (under Added).

### Added

-   `config/page-navigation.yaml` is read from the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default. The plugin used to read `config/` only. In a build whose config folder is another one, a `page-navigation.yaml` left in `config/` is no longer found: the default class applies, without a warning, as for a site that has no such file. Move the file into the config folder the build uses.
-   Config checks: an unknown key (`active_class:`, also a name every JavaScript object inherits such as `constructor:`), an `active_page_nav_class` that is no text (`5`, `true`, a list) or an empty or blank string, and a file whose top level is no mapping each print a warning naming `config/page-navigation.yaml`, and the default `page-nav__link--active` applies. Before, a number or a list was written into the class attribute as it stood, a string of spaces left the current page without a class, and the rest was silent. To leave the key unset without a warning, remove it or leave its value empty (`active_page_nav_class:`).

### Changed

-   Pages without a `position`, and pages that share one, are ordered by the character codes of their `href`, the same on every machine, no longer by the locale-aware comparison of the machine that builds. For file names of lowercase ASCII letters, digits, hyphens and dots the order is the same as before. It differs where names hold capitals (`Intro.html` now sorts before `api.html`), underscores (`a-b.html` now before `a_b.html`) or non-ASCII letters (`über.html` now after `z.html`). If the new order is not the one you want, give the pages a `position`.
-   Warnings go through the shared Nera logger. The prefix has one space after the warning sign instead of two; the text is unchanged:

    ```text
    before  ⚠️  plugin-page-navigation: skipping an invalid page_navigation entry on /n.html — each entry must be a mapping with href and name.
    after   ⚠️ plugin-page-navigation: skipping an invalid page_navigation entry on /n.html — each entry must be a mapping with href and name.
    ```

    A script that matches the old prefix in the build log needs the new one.
-   The class name is trimmed: `active_page_nav_class: " is-current "` gives `is-current`.
-   Requires Node.js 22.12.0 or later (`engines` was `>=20.0.0`). This documents the real floor: `@nera-static/core`, which the plugin runs in, requires it since 4.17.0. `@nera-static/plugin-utils` is `^1.10.0` (was `^1.2.0`).
-   The three views are indented with 4 spaces like every other Nera template (were 2), and `helper/setup.pug` ends with a line break. What they render is byte for byte the same, so a site that published the templates before has nothing to pick up.
-   The package entry exports only the hook `getMetaData`; the logic lives in `src/`. Called without pages, or with `pagesData` that is no list, the hook returns an empty list (it handed back what it was given); Nera always passes the list.
-   The shipped `config/page-navigation.yaml` explains its key in comments. Its value is the same.
-   `npx nera-page-navigation` publishes every file under `views/`: the same three files as before, logged in another order.
-   README follows the outline every Nera plugin README uses: installation with `nera add page-navigation`, a key table under Configuration, a Warnings section, no Author and Links sections.
-   `package.json`: the generic keywords `plugin` and `static-site` are gone; the description is reworded.
-   This file: the entries of 2.0.0 to 2.4.1 use the Keep a Changelog groups only (their wording is kept), and 2.0.0 and 2.1.0 carry the date npm published them on.
-   Internal: the tests use `@nera-static/test-utils` and build a site through `@nera-static/core`, the publish command is tested in a temporary Nera project with `--force` instead of a folder inside the repo, and `npm run lint` runs `nera-stan`. `npm test` now runs the suite once; `npm run test:watch` watches.

### Fixed

-   A `page_navigation` entry that is a date (`- 2026-10-01`) is skipped with the warning, like every other entry that is no mapping. It rendered an empty link.
-   A page without an `href` gets an empty `meta.pageNav.elements` instead of ending the build with a `TypeError`. Nera gives every page it reads an `href`; a page object built by another plugin may lack one.
-   A key another plugin put next to `content` and `meta` on a page object is kept. The hook returned `content` and `meta` only.

## [2.5.1] - 2026-11-27

### Fixed

-   The package now ships `CHANGELOG.md`, like the other plugins, so the
    release notes are readable from `node_modules` and on npm.
-   `LICENSE` names the real copyright year instead of a template
    placeholder.

### Removed

-   The `test:clean` script: it ran `test/teardown.js`, which does not exist.
    The tests clean up after themselves.

## [2.5.0] - 2026-10-13

### Added

-   **`+simpleNav` and `+pipeSeparated` name their `<nav>`.** Both mixins take
    an optional `label`, rendered as `aria-label`, defaulting to
    `t('Page navigation')`. A page with a main menu as well no longer has two
    unnamed navigation landmarks (`a11y-nav-name` in `nera check`). Classes
    and structure are unchanged; `+linkList` (a `<ul>`) is untouched. A site
    that published the template before picks this up with
    `npx nera-page-navigation --force`, or by adding the attribute to its copy.

## [2.4.3] - 2026-10-08

### Fixed

-   README: template paths now describe the `theme/` site layout that
    `nera new` scaffolds — templates publish to
    `theme/views/vendor/plugin-page-navigation/`, and the include examples are explained
    from `theme/views/layouts/layout.pug` and `theme/views/pages/`. A short note
    covers older sites that render from root `views/`, and Compatibility notes
    the `theme/` layout's Nera v4.6.0+ floor.

## [2.4.2] - 2026-10-08

### Fixed

-   README: documents the location-independent `include /vendor/plugin-page-
    navigation/page-navigation` form alongside the relative one, and its Nera
    v4.3.0+ floor in Compatibility.

## [2.4.1] - 2026-07-22

### Changed

-   **recommend running this plugin last.** Pages created by another plugin —
    `@nera-static/plugin-tags`' tag overview pages, for instance — do not exist
    when this plugin runs in its default alphabetical slot, so they get no
    `meta.pageNav` at all. Listing `plugin-page-navigation` under `end:` in
    `config/plugin-order.yaml` gives them navigation like any other directory:
    each tag overview page becomes a sibling of the others, with the current one
    highlighted. Safe in the ordering sense too — the plugin reads only
    generator-produced fields and writes only `meta.pageNav`
-   added a guarded Pug snippet for custom markup. A missing `meta.pageNav` is
    `undefined`, so reading `.elements` off it throws, and nothing in the
    generator catches a render error — one such page fails the whole build.
    Ordering fixes today's case; the guard is what stays correct when another
    page-generating plugin is added later
-   Compatibility now splits the two floors: the plugin itself is v4.1.0+, while
    the recommended `config/plugin-order.yaml` entry needs **v4.2.0+**, where
    that file started being read
-   2.4.0 described this gap as something to work around rather than to fix, on
    the reasoning that navigation across generated pages was unwanted. That was
    a preference, not a defect: including the current page and highlighting it
    is how this plugin works everywhere else. Corrected here

## [2.4.0] - 2026-07-22

### Fixed

-   **a malformed `page_navigation` entry no longer kills the build.** An empty
    list item is parsed by YAML as `null`, passed every check, and then threw
    `Cannot read properties of null (reading 'current')` inside the template.
    Nothing in the generator catches a render error, so one page's typo took the
    whole site down. Entries that are not mappings are now skipped with a
    warning naming the page

### Added

-   a custom `page_navigation` with a **single** entry now renders. The
    two-entry minimum was applied to explicit navigation as well as to derived
    sibling navigation, so a one-link nav the user had asked for was discarded
    silently. Automatic sibling navigation still requires two pages — a page
    linking only to itself is noise

### Changed

-   the `meta.pageNav` example showed `activeClass: 'active'`; the real default
    is `page-nav__link--active`, as the Configuration section already said
-   the same example showed `position: 1`; emitted positions are **0-based**,
    and they are the index in the sorted list, not the `position` written in
    frontmatter. Both are now spelled out
-   documented the two cases that produce no navigation at all: pages at the
    site root, and a directory holding a single page
-   documented the sort rule — pages with an explicit `position` first, ordered
    by it, then the rest ordered by `href`, with `position: 0` treated as a real
    value
-   documented that custom entries are passed through verbatim, so `current`
    must be set by hand for the active class to apply, and that a non-list
    `page_navigation` is ignored
-   documented that link text comes from the sibling page's `title`
-   noted that pages generated by other plugins (such as
    `@nera-static/plugin-tags`' tag overviews) are created after this plugin
    runs and therefore have no `meta.pageNav` at all
-   Template Publishing now states that the skip is **directory**-level and that
    `--force` is what delivers a template change to a site that has already
    published. **Anyone who published before v2.2.0 still has the template that
    could not compile, and only `--force` replaces it**
-   Compatibility: Node.js corrected from `>= 18` to `>= 20.0.0`, matching
    `engines.node` since 2.3.0; added the `@nera-static/plugin-utils` range; and
    noted that the Nera `v4.1.0+` line is a baseline, not a requirement
-   `📊 Generated Output` now shows the markup all three mixins actually
    produce, generated by rendering them
-   Development uses `npx vitest run`; `npm test` is watch mode and never exits
-   added a `🤝 Contributing` section, and stated that the BEM class names are a
    public contract

## [2.3.0] - 2026-07-21

### Changed

-   raised minimum Node from 18 to 20; Node 18 reached end-of-life on
    2025-04-30 and the dev toolchain requires Node 20+

## [2.2.0] - 2026-07-20

### Added

-   `helper/mixins.pug` and `helper/setup.pug` are now published alongside
    `page-navigation.pug`. Only the entry template was copied before, so the
    documented `+simpleNav`, `+pipeSeparated` and `+linkList` mixins had no
    source to come from
-   `--force` flag on `nera-page-navigation`, to re-publish over an existing
    `views/vendor/plugin-page-navigation/`. Without it, publishing skips as
    before

### Fixed

-   **the published template can now actually compile.** It began with
    `include ../node_modules/@nera-static/plugin-page-navigation/views/helper/mixins`,
    which resolves to `views/vendor/node_modules/…` once published — a path
    that never exists. Rendering a site failed with
    `ENOENT: ... views/vendor/node_modules/@nera-static/plugin-page-navigation/views/helper/mixins.pug`.
    The include is now relative to the template itself
-   **the active-link class no longer disappears without a config file.**
    `activeClass` came straight from config with no JS fallback, so a site
    with no `config/page-navigation.yaml` got `undefined` and the current page
    was styled like every other link. It now defaults to
    `page-nav__link--active`, matching the shipped config
-   **page ordering is deterministic when only some pages set `position`.**
    The fallback was the page's index in the *unsorted* filtered list, so an
    explicit `position: 1` tied with the second unpositioned page and the
    winner depended on `fs.readdir` order. Pages with an explicit `position`
    now come first, ordered by it; the rest follow, ordered by `href`
-   `position: 0` is treated as a real value rather than as absent
-   a non-array `page_navigation` is ignored instead of being passed to the
    template. A string of two or more characters passed the old `length > 1`
    check and pug then iterated it one character at a time, rendering a link
    per letter

### Changed

-   configuration is read inside `getMetaData` rather than at module load, so
    edits take effect without a restart
-   `@nera-static/plugin-utils` range raised to `^1.2.0`, where `force` lands
-   the include example uses the layout-relative form; the documented
    `views/vendor/…` resolved to `views/layouts/views/vendor/…` and could
    never work
-   the configuration example now shows the real default,
    `page-nav__link--active`, instead of `active`, which nothing used
-   fixed an invalid `npx` invocation; the command is `npx nera-page-navigation`

## [2.1.0] - 2025-07-19

### Added

-   Professional CHANGELOG.md for release tracking
-   Enhanced README.md with comprehensive documentation and examples
-   Support for Nera v4.1.0 static site generator
-   BEM (Block Element Modifier) CSS methodology for all templates
-   Enhanced template publishing system via `bin/publish-template.js`
-   Comprehensive test suite with 5 tests covering all functionality

### Changed

-   Updated @nera-static/plugin-utils to v1.1.0 for improved compatibility
-   Improved package.json metadata and repository references
-   Enhanced code documentation and examples
-   Modernized CSS classes using BEM methodology:
    -   `.page-nav` (main navigation block)
    -   `.page-nav__item` (navigation list items)
    -   `.page-nav__link` (navigation links)
    -   `.page-nav__link--active` (active navigation link)
    -   `.page-nav--list` (list-style navigation modifier)
    -   `.page-nav--pipe-separated` (pipe-separated navigation modifier)
-   Maintains stable API with `getMetaData()` function
-   Full compatibility with Nera v4.1.0 plugin system
-   Zero breaking changes from previous version
-   All tests passing (5/5)
-   Template publishing to `views/vendor/plugin-page-navigation/`
-   Sibling page navigation within directory structures

## [2.0.0] - 2025-07-19

### Added

-   Initial stable release for Nera static site generator
-   Sibling page navigation generation within directories
-   Support for custom position ordering via frontmatter
-   Built-in Pug templates with multiple navigation styles
-   Automatic active page highlighting
-   Template publishing system
-   Comprehensive test coverage
-   Simple navigation, pipe-separated, and list-style formats
-   Directory-based sibling page detection
-   Configurable active page CSS classes
-   Template inheritance and mixins
-   Integration with @nera-static/plugin-utils
-   Node.js >=18 support
-   ES modules architecture
-   Modern development tooling (Vitest, ESLint, Husky)

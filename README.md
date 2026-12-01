# @nera-static/plugin-page-navigation

[![Test](https://github.com/seebaermichi/nera-plugin-page-navigation/actions/workflows/test.yml/badge.svg)](https://github.com/seebaermichi/nera-plugin-page-navigation/actions/workflows/test.yml)
[![npm version](https://img.shields.io/npm/v/@nera-static/plugin-page-navigation)](https://www.npmjs.com/package/@nera-static/plugin-page-navigation)

A plugin for the [Nera](https://github.com/seebaermichi/nera) static site generator that links the pages of a directory to each other, or the pages a page lists in its frontmatter. It ships a Pug template and mixins that render the links and mark the current page.

📖 **Documentation:** [nera.js.org](https://nera.js.org)

## ✨ Features

-   A navigation between the pages of the same directory, on every one of them
-   The order from an optional `position` in the frontmatter, else from the file names
-   A list of your own per page, with `page_navigation` in its frontmatter
-   The data in every template as `meta.pageNav`
-   A ready-made Pug template with three mixins: plain links, pipe-separated links, a link list
-   The current page's link is marked with a class you can rename
-   A typo in a `page_navigation` list costs one entry and prints a warning; the build goes on
-   Static output, no script in the browser

## 🚀 Installation

```bash
nera add page-navigation
```

`nera add` installs the package, copies `config/page-navigation.yaml` into your site when it has none, and publishes the templates (see [Template Publishing](#️-template-publishing)). By hand:

```bash
npm install @nera-static/plugin-page-navigation
npx nera-page-navigation
```

Nera detects the plugin and applies it during `nera build`. The config file is optional: without it the default under [Configuration](#️-configuration) applies, and the copied file holds exactly that.

## 🧩 Usage

Include the published template in your layout:

```pug
aside
    include /vendor/plugin-page-navigation/page-navigation
```

Every page that shares its directory with at least one other page now carries links to all pages of that directory, with the link to the page itself marked (see [Generated Output](#-generated-output)). The link text is each page's `title`.

The path with a leading `/` works from every template (Nera v4.3.0 or later). A relative path is relative to the **including file**: from `theme/views/layouts/layout.pug` it is `include ../vendor/plugin-page-navigation/page-navigation`.

To order the pages, give them a `position` (see [Sibling navigation](#sibling-navigation)); for links of your own on one page, list them in its frontmatter (see [Custom navigation](#custom-navigation)); for another look, call another mixin (see [Mixins](#mixins)).

## ⚙️ Configuration

`config/page-navigation.yaml` in your site. The file and its one key are optional.

| Key | Default | Meaning |
|---|---|---|
| `active_page_nav_class` | `page-nav__link--active` | The class on the link to the current page, next to `page-nav__link`. Several classes separated by spaces work too. |

A key the plugin does not know and a class that is no text (a number, a list, an empty string) are ignored with a [warning](#️-warnings), and the default applies. To leave the key unset without a warning, remove it or leave its value empty (`active_page_nav_class:`). The file is looked up in the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default, and only there: when a build uses another config folder, a `page-navigation.yaml` in `config/` is not read.

The file the package ships, and `nera add` copies:

```yaml
# Default configuration for @nera-static/plugin-page-navigation.
#
# This file is documentation and a starting point. The plugin reads
# config/page-navigation.yaml from YOUR project root, not from this package:
# copy this file there and edit it. The key is optional; the value below is
# the default.

# CSS class the shipped mixins put on the link to the current page, next to
# `page-nav__link`.
active_page_nav_class: page-nav__link--active
```

## Sibling navigation

Pages in the same directory are siblings. Each link's text is the sibling's `title`; a page without one gives an empty link, so give every page a title.

```yaml
---
title: Page A
position: 1
---
```

`position` is optional and sets the order:

-   pages with a `position` come **first**, ordered by it;
-   pages without one follow, ordered by their `href`, so by file name, as are pages with the same `position`;
-   `position: 0` is a position, not "none".

The order by `href` compares the characters by their code, so it is the same on every machine: digits before capitals, capitals before lowercase letters, `-` before `_`, and letters such as `ü` after `z`. File names of lowercase letters, digits and hyphens sort as you expect.

Two cases give **no navigation**, without a warning, both on purpose:

-   **Pages at the site root.** A page directly in `pages/` would link to every top-level page, which is the main menu's job. A `page_navigation` of its own (below) works there.
-   **A directory with a single page**, which would only link to itself.

## Custom navigation

A page can list its links itself. One entry is enough:

```yaml
---
title: Page with custom nav
page_navigation:
    - href: /index.html
      name: Home
    - href: /contact.html
      name: Contact
      current: true
---
```

The entries reach the template **exactly as written**. Nothing is computed for them, so set `current: true` yourself on the one that should carry the active class.

Each entry must be a mapping. Anything else, most often an empty list item, is skipped with a [warning](#️-warnings) and the other entries stay. A `page_navigation` that is no list at all (a text, a mapping) leaves the page without a navigation, also without its siblings.

## Pages generated by other plugins

Some plugins **create** pages, such as `@nera-static/plugin-tags` with its tag overview pages. Plugins run in the order `start:` → alphabetical → `end:`, so by default this plugin runs before `plugin-tags`, and the pages created later have **no `meta.pageNav` at all**: not an empty one, no key.

**Run this plugin last.** In your site's `config/plugin-order.yaml`:

```yaml
plugin-order:
    - end:
          - plugin-page-navigation
```

Every page then gets its navigation, the generated ones too: each tag overview page is a sibling of the others in `/tags/`. The plugin reads only `href`, `dirname`, `title`, `position` and `page_navigation` and writes only `meta.pageNav`, so its place in the order cannot disturb another plugin.

**Guard your own markup either way.** A missing `meta.pageNav` is `undefined`, so reading `.elements` off it throws and the whole build fails. The shipped template guards. If you write your own:

```pug
if meta.pageNav && meta.pageNav.elements.length
    nav.page-nav
        each item in meta.pageNav.elements
            a.page-nav__link(href=item.href, class=item.current ? meta.pageNav.activeClass : '') #{ item.name }
```

## Mixins

The published `page-navigation.pug` calls `+simpleNav`. The two other mixins stand commented out below it; uncomment the one you want in your copy:

| Mixin | Renders |
|---|---|
| `+simpleNav(label)` | the links side by side in a `<nav>` |
| `+pipeSeparated(label)` | the links in a `<nav>`, separated by ` \| ` |
| `+linkList` | the links as a `<ul>` |

`+simpleNav` and `+pipeSeparated` name their `<nav>` with `aria-label`, so it stays distinct from your main menu for screen readers (and `nera check` reports no `a11y-nav-name`). The label is the translation key `Page navigation`; translate it under `translations.<lang>` in `config/app.yaml`, or pass your own: `+simpleNav(t('In this section'))`. `+linkList` renders a `<ul>`: wrap it in your own labelled `nav`.

## 🛠️ Template Publishing

```bash
npx nera-page-navigation
```

copies three files:

```
theme/views/vendor/plugin-page-navigation/
├── page-navigation.pug      # the entry template
└── helper/
    ├── mixins.pug           # the three mixins
    └── setup.pug            # the loop they share
```

The destination is **theme-aware**: with a `theme/` folder (what `nera new` scaffolds) it is under `theme/views/`, and on an older site without one it is the root `views/vendor/plugin-page-navigation/`.

Publishing **skips** when `…/vendor/plugin-page-navigation/` already exists, so your edits are never overwritten, and so **upgrading the plugin never updates your published templates**. The check is on the folder, not on each file: a template you deleted is not restored, and the command still exits 0. To pull in the current ones, discarding your changes to them:

```bash
npx nera-page-navigation --force
```

> **Published before v2.2.0?** The template shipped up to v2.1.0 could not compile, and only `--force` replaces it. Published before v2.5.0, your copy has no `aria-label` on its `<nav>`.

## 🎨 Styling

The class names follow BEM:

```css
.page-nav { }
.page-nav__item { }
.page-nav__link { }
.page-nav__link--active { }
.page-nav--list { }
.page-nav--pipe-separated { }
```

These class names are a **public contract**. You style them from your own stylesheet, so renaming one is a breaking change and ships as a major version.

## 📊 Generated Output

Every page the plugin sees gets `meta.pageNav`, always with both keys and with `elements` as a list, empty when there is nothing to render:

```js
meta.pageNav = {
    activeClass: 'page-nav__link--active',
    elements: [
        {
            current: true,              // is this the page being rendered?
            name: 'Page Title',         // the sibling's `title`
            position: 0,                // its index in the list, from 0
            href: '/path/to/page.html',
        },
    ],
}
```

`position` here is the entry's **index in the finished list**, not the `position` you write in the frontmatter, which is only a sort key. For a `page_navigation` of your own, `elements` holds your entries as written, so `current` and `position` are there only if you wrote them.

The markup comes from the mixin the template calls. For two pages, the second one current (line breaks added for reading):

`+simpleNav`:

```html
<nav class="page-nav" aria-label="Page navigation">
    <a class="page-nav__link" href="/index.html">Home</a>
    <a class="page-nav__link page-nav__link--active" href="/about.html">About</a>
</nav>
```

`+pipeSeparated`:

```html
<nav class="page-nav page-nav--pipe-separated" aria-label="Page navigation">
    <a class="page-nav__link" href="/index.html">Home</a>&nbsp;|&nbsp;
    <a class="page-nav__link page-nav__link--active" href="/about.html">About</a>
</nav>
```

`+linkList`:

```html
<ul class="page-nav page-nav--list">
    <li class="page-nav__item">
        <a class="page-nav__link" href="/index.html">Home</a>
    </li>
    <li class="page-nav__item">
        <a class="page-nav__link page-nav__link--active" href="/about.html">About</a>
    </li>
</ul>
```

When `meta.pageNav.elements` is empty, the template renders nothing at all.

## ⚠️ Warnings

Each problem prints one line and the build goes on:

```text
⚠️ plugin-page-navigation: skipping an invalid page_navigation entry on /docs/intro.html — each entry must be a mapping with href and name.
⚠️ plugin-page-navigation: config/page-navigation.yaml: invalid active_page_nav_class 5, using "page-nav__link--active"
⚠️ plugin-page-navigation: config/page-navigation.yaml: ignoring unknown key "active_class"
⚠️ plugin-page-navigation: config/page-navigation.yaml: expected a mapping at the top level, using defaults
```

The first names the page whose frontmatter holds the entry. A `config/page-navigation.yaml` that is no valid YAML stops the build with the parser's message.

## 🧩 Compatibility

-   **Nera**: v4.1.0 or later (the engine is `@nera-static/core` since 4.9; before that it was the cloned generator). The plugin uses nothing above the 4.x line, and a relative include needs no Pug `basedir`. `config/plugin-order.yaml`, for [running the plugin last](#pages-generated-by-other-plugins), is read from v4.2.0; the root-absolute `include /vendor/…` needs v4.3.0 or later; the `theme/` folder layout of the examples, what `nera new` scaffolds, needs v4.6.0 or later.
-   **Node.js**: 22.12.0 or later, whichever Nera version runs the plugin. `@nera-static/core` declares the same floor since 4.17.0; an older core also accepts an older Node, this plugin does not.
-   **`@nera-static/plugin-utils`**: `^1.10.0`, which brings the shared config reader, logger and sort order.
-   **Plugin API**: `getMetaData()` writes `meta.pageNav` to every page.

## 🧪 Development

```bash
npm install
npm test
npm run lint
```

`npm test` runs the suite once, `npm run test:watch` in watch mode. `npm run lint` runs [`nera-stan`](https://www.npmjs.com/package/@nera-static/stan), the Nera style check. The tests cover the config, the siblings and their order, the `page_navigation` entries, the hook, the template and mixins (rendered with Pug), the publish command and a throwaway site built with the real `@nera-static/core` in a temp directory.

## 🤝 Contributing

See the [Nera contributing guide](https://github.com/seebaermichi/nera/blob/main/CONTRIBUTING.md) and the [style guide](https://nera.js.org/docs/style-guide/). For this repo: bump the version and update `CHANGELOG.md` in the same commit as the change, and treat the config key, `meta.pageNav`, the template markup and its BEM class names as public contract, so changing any of them is a major release. Releases publish from CI on a pushed `v*` tag.

## 📦 License

MIT, see [LICENSE](LICENSE).

#!/usr/bin/env node

import path from 'node:path'
import { publishAllTemplates } from '@nera-static/plugin-utils'

// Copies everything under views/ (the entry template and helper/, which it
// includes) into the site's vendor folder: on a themed site
// theme/views/vendor/plugin-page-navigation/, else views/vendor/…. An
// existing folder is left alone unless --force is passed.
const published = publishAllTemplates({
    pluginName: 'plugin-page-navigation',
    sourceDir: path.resolve(import.meta.dirname, '../views/'),
    force: process.argv.includes('--force'),
})

process.exit(published ? 0 : 1)

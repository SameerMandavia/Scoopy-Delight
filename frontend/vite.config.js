import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import purgeCSS from '@fullhuman/postcss-purgecss'

const walk = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')]
  })

/** After the build, writes the list of every emitted file (and a version hash) into dist/sw.js. The big 3D files are left out: only devices that show the 3D cone download them. */
function swPrecache() {
  let outDir = 'dist'
  return {
    name: 'sw-precache',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    closeBundle: {
      order: 'post',
      handler() {
        const swPath = path.resolve(outDir, 'sw.js')
        if (!fs.existsSync(swPath)) return
        const files = walk(path.resolve(outDir)).filter((f) => f !== 'sw.js' && f !== 'index.html' && f !== 'og-image.png' && !f.startsWith('images/shot-') && !/^assets\/(three|coneScene|arScene|USDZExporter)-/.test(f))
        const urls = ['/', ...files.map((f) => `/${f}`)]
        const version = crypto.createHash('md5').update(urls.join('|')).digest('hex').slice(0, 8)
        let sw = fs.readFileSync(swPath, 'utf8')
        sw = sw.replace(/\/\*VERSION\*\/.*?\/\*END\*\//, `'${version}'`)
        sw = sw.replace(/\/\*PRECACHE\*\/.*?\/\*END\*\//s, JSON.stringify(urls))
        fs.writeFileSync(swPath, sw)
      },
    },
  }
}

/** Puts the default theme schedule (src/shared/data/seasonDefaults.json) into the pre-paint script in index.html. */
function seasonDefaults() {
  return {
    name: 'season-defaults',
    transformIndexHtml(html) {
      const json = fs.readFileSync(path.resolve('src/shared/data/seasonDefaults.json'), 'utf8')
      return html.replace('/*__SEASON_DEFAULTS__*/null', JSON.stringify(JSON.parse(json)))
    },
  }
}

/**
 * Bootstrap ships every component; this drops the CSS rules our pages never use (production build only, Bootstrap's file only).
 * Anything React-Bootstrap or Bootstrap's own scripts add at run time is safelisted by prefix, so dialogs, toasts, collapse etc. keep working.
 */
const SAFE = [/^modal/, /^fade/, /^show/, /^collaps/, /^offcanvas/, /^toast/, /^tooltip/, /^popover/, /^dropdown/, /^spinner/, /^btn/, /^form-/, /^is-/, /^was-/, /^invalid/, /^valid/, /^table/, /^nav/, /^navbar/, /^active/, /^disabled/, /^focus/, /^visually-hidden/, /^bs-/, /^arrow/, /^placeholder/, /^carousel/, /^accordion/, /^alert/, /^badge/, /^close/, /^text-/, /^bg-/, /^border/, /^rounded/, /^shadow/, /^fw-/, /^fs-/, /^small/, /^lead/, /^display-/, /^col/, /^row/, /^g[xy]?-/, /^offset/, /^order/, /^container/, /-(sm|md|lg|xl|xxl)(-|$)/, /^d-/, /^flex/, /^justify/, /^align/, /^gap/, /^m[tbxyse]?-/, /^p[tbxyse]?-/, /^w-/, /^h-/, /^position/, /^float/, /^overflow/, /^list/, /^ratio/, /^vstack/, /^hstack/, /^stack/]
const bootstrapPurge = (prod) => ({
  postcssPlugin: 'bootstrap-only-purge',
  Once(root, helpers) {
    if (!prod || !/bootstrap(\.min)?\.css$/.test(root.source?.input.file ?? '')) return
    const plugin = purgeCSS({
      content: ['index.html', 'src/**/*.{jsx,js}'],
      safelist: { standard: SAFE, deep: [/data-bs-theme/], greedy: [/^modal/, /^toast/, /^tooltip/, /^dropdown/] },
      variables: false, keyframes: false, fontFace: false,
    })
    return plugin.OnceExit ? plugin.OnceExit(root, helpers) : plugin.Once?.(root, helpers)
  },
})
bootstrapPurge.postcss = true

// the browser only ever talks to its own origin; Vite forwards /api to Spring Boot
const proxy = { '/api': 'http://127.0.0.1:8080' }

export default defineConfig(({ command }) => ({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } }, // jsconfig.json tells the editor the same
  server: { proxy },
  preview: { proxy },
  css: { postcss: { plugins: [bootstrapPurge(command === 'build')] } },
  plugins: [react(), seasonDefaults(), swPrecache()],
  test: { root: import.meta.dirname, globals: true, environment: 'node', include: ['tests/**/*.test.js'], setupFiles: ['tests/setup.js'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/USDZExporter|libs.fflate/.test(id)) return undefined // a file of its own, only for an iPhone's AR view
          if (id.includes('/three/')) return 'three' // the 3D cones, loaded late
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion'
          if (id.includes('react-icons')) return 'icons'
          if (id.includes('react-bootstrap') || id.includes('@restart') || id.includes('@popperjs')) return 'bootstrap-ui'
          return 'vendor'
        },
      },
    },
  },
}))

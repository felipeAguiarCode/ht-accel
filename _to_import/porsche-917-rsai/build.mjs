import { build } from 'esbuild'
import fs from 'node:fs'
const js = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2021',
  legalComments: 'eof',
})
const read = (f) => fs.readFileSync(f, 'utf8')
const b64 = (f) => fs.readFileSync(f).toString('base64')
const title = 'node_modules/@fontsource/barlow-condensed/'
const css = read('src/style.css')
const result = read('src/index.html')
  .replace('/*STYLE*/', () => css)
  .replace('/*JS*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace(
    /@(front|rear|profile|top|doors|engine|(?:gulf|hippie)(?:-perfil|-traseira|-topo|-central-ia|-motor)?)@/g,
    (_, file) => {
      const p = 'posters/' + file + '.webp'
      return fs.existsSync(p) ? 'data:image/webp;base64,' + b64(p) : ''
    },
  )
const license = ['node_modules/three/LICENSE', title + 'LICENSE'].map(read).join('\n')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/porsche-917-rsai.html',
  result + '\n<!--\n' + license.replaceAll('--', '—') + '\n-->',
)

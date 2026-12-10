import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/* Service worker: no build, preenche a lista de ficheiros a guardar para uso sem rede
   e dá um nome de cache novo, para os telemóveis instalados receberem a nova versão. */
function serviceWorker() {
  let outDir = 'dist'
  const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
  return {
    name: 'registos-sw',
    configResolved(c) { outDir = c.build.outDir },
    // Em desenvolvimento, serve o sw.js com valores mínimos
    configureServer(server) {
      server.middlewares.use('/sw.js', (req, res) => {
        res.setHeader('Content-Type', 'application/javascript')
        res.end(readFileSync('public/sw.js', 'utf8').replace('self.__BUILD_ID__', "'dev'").replace('self.__ASSETS__', "['./']"))
      })
    },
    closeBundle() {
      const file = join(outDir, 'sw.js')
      const assets = walk(outDir).map(p => './' + relative(outDir, p).split('\\').join('/')).filter(p => p !== './sw.js' && !p.endsWith('.map'))
      const src = readFileSync(file, 'utf8')
        .replace('self.__BUILD_ID__', JSON.stringify(Date.now().toString(36)))
        .replace('self.__ASSETS__', JSON.stringify(['./', ...assets.filter(a => a !== './index.html'), './index.html']))
      writeFileSync(file, src)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: funciona na raiz de um domínio ou numa subpasta (ex.: GitHub Pages)
  base: './',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), serviceWorker()],
  // Abre no celular/iPad: escuta na rede local (IP do PC) e aceita domínios de túnel (ngrok, etc.)
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
})

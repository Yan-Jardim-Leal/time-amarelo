import { apagarArquivo, gravarArquivo, lerArquivo, listarChaves } from './db'
import { perfilAtivo } from './perfil'
import { cargoDe } from './cargos'
import { mapAtual } from './map-store'
import { empresa } from '../data/mock'
import { todosElementos } from './elementos-store'
import { todosRegistros } from './registros-store'

/*
 * Backup de tudo o que o app guarda neste aparelho: cadastro, registros, lixeira, prazos, MAP,
 * cargos, avisos (localStorage) e os arquivos (plantas, fotos e anexos, no IndexedDB).
 *
 * O arquivo é um JSON:
 *   { formato: 'vigora-backup', versao: 1, criadoEm, por, edificio, dados: { chave: texto }, arquivos: [{ chave, tipo, base64 }] }
 * Restaurar substitui os dados do aparelho pelos do arquivo; a sessão de quem está usando continua.
 */

const FORMATO = 'vigora-backup'
const PREFIXO = 'sa:'
// Ficam de fora: quem está conectado, quando foi o último backup e a lista de edifícios (são deste aparelho)
export const FORA_BACKUP = ['sa:sessao', 'sa:perfil', 'sa:backup-ultimo', 'sa:edificios-v1']
// Na troca de edifício, também ficam o tutorial e os cargos, que valem para todos os edifícios
export const FORA_EDIFICIO = [...FORA_BACKUP, 'sa:tutorial-visto', 'sa:cargos-v1']
// Cópias guardadas dos outros edifícios (src/lib/edificios.js): nunca entram nem saem num backup
export const ehCopiaDeEdificio = (k) => String(k).startsWith('edificio:')

const NOMES = {
  'sa:registros-v4': 'Registros',
  'sa:lixeira-v1': 'Lixeira',
  'sa:elementos-v1': 'Equipamentos e instalações',
  'sa:map-v1': 'Dados do MAP',
  'sa:prazos-v1': 'Prazos legais',
  'sa:cargos-v1': 'Cargos',
  'sa:alertas-log-v1': 'Avisos enviados',
  'sa:alertas-config-v1': 'Configuração dos avisos',
  'sa:plantas-v1': 'Plantas',
  'sa:edificio-configurado': 'Edifício configurado',
  'sa:tutorial-visto': 'Tutorial visto',
}

// O cadastro e os registros de exemplo só vão para o armazenamento na primeira alteração:
// sem isto, um backup feito antes disso sairia sem eles
const DA_MEMORIA = { 'sa:elementos-v1': () => todosElementos(), 'sa:registros-v4': () => todosRegistros() }

function chavesLocais(fora = FORA_BACKUP) {
  const out = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIXO) && !fora.includes(k)) out.push(k)
    }
  } catch {
    // sem acesso ao armazenamento
  }
  return out.sort()
}

const contar = (texto) => {
  try {
    const v = JSON.parse(texto)
    return Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : null
  } catch {
    return null
  }
}

/** O que está guardado agora, para mostrar antes de baixar. */
export async function resumoAtual() {
  const chaves = [...new Set([...chavesLocais(), ...Object.keys(DA_MEMORIA)])].sort()
  const itens = chaves.map((k) => ({ chave: k, nome: NOMES[k] || k.slice(3), n: contar(localStorage.getItem(k) ?? JSON.stringify(DA_MEMORIA[k]?.() ?? null)) }))
  let arquivos = []
  try {
    arquivos = (await listarChaves()).filter((k) => !ehCopiaDeEdificio(k))
  } catch {
    // sem IndexedDB
  }
  return { itens, arquivos: arquivos.length, fotos: arquivos.filter((k) => String(k).startsWith('foto:')).length }
}

const paraBase64 = (blob) =>
  new Promise((ok, erro) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] || '')
    r.onerror = () => erro(r.error)
    r.readAsDataURL(blob)
  })

const deBase64 = (b64, tipo) => {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: tipo || 'application/octet-stream' })
}

/** Monta o arquivo de backup. `onProgresso(feitos, total)` acompanha os arquivos. */
export async function gerarBackup({ onProgresso, fora = FORA_BACKUP, interno = false } = {}) {
  const dados = Object.fromEntries(chavesLocais(fora).map((k) => [k, localStorage.getItem(k)]))
  for (const [k, f] of Object.entries(DA_MEMORIA)) dados[k] ??= JSON.stringify(f())
  let chaves = []
  try {
    chaves = (await listarChaves()).filter((k) => !ehCopiaDeEdificio(k))
  } catch {
    // sem IndexedDB: vai só o texto
  }
  const arquivos = []
  for (let i = 0; i < chaves.length; i++) {
    const blob = await lerArquivo(chaves[i]).catch(() => null)
    if (blob) arquivos.push({ chave: String(chaves[i]), tipo: blob.type, base64: await paraBase64(blob) })
    onProgresso?.(i + 1, chaves.length)
  }
  const eu = perfilAtivo()
  const conteudo = {
    formato: FORMATO,
    versao: 1,
    criadoEm: new Date().toISOString(),
    por: { nome: eu.nome, cargo: cargoDe(eu.nome).nome },
    edificio: mapAtual()?.estabelecimento || empresa.nome,
    dados,
    arquivos,
  }
  if (!interno) {
    try {
      localStorage.setItem('sa:backup-ultimo', conteudo.criadoEm)
    } catch {
      // segue
    }
  }
  return new Blob([JSON.stringify(conteudo)], { type: 'application/json' })
}

export function ultimoBackup() {
  try {
    return localStorage.getItem('sa:backup-ultimo')
  } catch {
    return null
  }
}

export function nomeDoBackup(edificio = mapAtual()?.estabelecimento || empresa.nome) {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  const slug = edificio
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
  return `vigora-backup-${slug || 'edificio'}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/** Lê e confere um arquivo de backup. Devolve o conteúdo e um resumo, ou lança um erro legível. */
export async function lerBackup(arquivo) {
  let conteudo
  try {
    conteudo = JSON.parse(await arquivo.text())
  } catch {
    throw new Error('Esse arquivo não é um backup do Vigora (não é um JSON válido).')
  }
  if (conteudo?.formato !== FORMATO || typeof conteudo.dados !== 'object') throw new Error('Esse arquivo não é um backup do Vigora.')
  if (conteudo.versao > 1) throw new Error('Esse backup foi feito por uma versão mais nova do app.')
  const itens = Object.entries(conteudo.dados).map(([k, v]) => ({ chave: k, nome: NOMES[k] || k.slice(3), n: contar(v) }))
  return { conteudo, resumo: { criadoEm: conteudo.criadoEm, por: conteudo.por, edificio: conteudo.edificio, itens, arquivos: conteudo.arquivos?.length || 0 } }
}

/** Substitui os dados deste aparelho pelos do backup. Depois, o app recarrega. */
export async function restaurarBackup(conteudo, { fora = FORA_BACKUP } = {}) {
  for (const k of chavesLocais(fora)) localStorage.removeItem(k)
  for (const [k, v] of Object.entries(conteudo.dados)) if (k.startsWith(PREFIXO) && !fora.includes(k)) localStorage.setItem(k, v)
  await apagarArquivosDoEdificio()
  for (const a of conteudo.arquivos || []) if (!ehCopiaDeEdificio(a.chave)) await gravarArquivo(a.chave, deBase64(a.base64, a.tipo))
}

/** Apaga os dados do edifício aberto (texto e arquivos), sem tocar nas cópias dos outros edifícios. */
export async function apagarDadosDoEdificio(fora = FORA_EDIFICIO) {
  for (const k of chavesLocais(fora)) localStorage.removeItem(k)
  await apagarArquivosDoEdificio()
}

async function apagarArquivosDoEdificio() {
  let chaves = []
  try {
    chaves = await listarChaves()
  } catch {
    return
  }
  for (const k of chaves) if (!ehCopiaDeEdificio(k)) await apagarArquivo(k).catch(() => {})
}

import { gravarArquivo, lerArquivo } from './db'
import { salvarFoto } from './fotos'
import { RS } from '../data/registros'

/*
 * Anexos dos registros (cópia do relatório, documento assinado, fotos).
 *
 * O registro guarda uma string por anexo; o arquivo fica no IndexedDB:
 *   'foto:ID#nome.jpg'   imagem reduzida (vai para os PDFs)
 *   'arq:ID#nome.pdf'    arquivo original (vai para o ZIP)
 *   'nome.jpg'           anexos antigos, de quando só o nome era guardado
 */

export function infoAnexo(s) {
  const m = /^(foto|arq):([^#]+)#(.*)$/.exec(String(s))
  if (!m) return { tipo: 'nome', nome: String(s) }
  return { tipo: m[1], id: `${m[1]}:${m[2]}`, nome: m[3] }
}

export const nomeAnexo = (s) => infoAnexo(s).nome

/** Guarda o arquivo e devolve a string do anexo. Imagens são reduzidas; o resto fica como veio. */
export async function salvarAnexo(arquivo) {
  if (arquivo.type.startsWith('image/')) {
    try {
      return `${await salvarFoto(arquivo)}#${arquivo.name}`
    } catch {
      // imagem que o navegador não decodifica (HEIC, por exemplo): guarda o original
    }
  }
  const id = `arq:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
  await gravarArquivo(id, arquivo)
  return `${id}#${arquivo.name}`
}

/** O arquivo guardado de um anexo (ou null nos anexos antigos). */
export async function arquivoDoAnexo(s) {
  const a = infoAnexo(s)
  return a.id ? lerArquivo(a.id) : null
}

/** Ids das fotos de uma lista de anexos. */
export const fotosDosAnexos = (lista = []) =>
  lista
    .map(infoAnexo)
    .filter((a) => a.tipo === 'foto')
    .map((a) => a.id)

/**
 * Todas as fotos de um registro, na ordem do documento: anexos do relato e, em cada etapa,
 * as fotos dos campos (ex.: "fotos do que foi feito") e os anexos (cópia do relatório,
 * documento assinado no papel). Cada uma vem com a legenda de onde saiu.
 */
export function fotosDoRegistro(reg) {
  const out = []
  const anexos = (lista, onde) => {
    for (const s of lista || []) {
      const a = infoAnexo(s)
      if (a.tipo === 'foto') out.push({ id: a.id, legenda: `${onde}: ${a.nome}` })
    }
  }
  anexos(reg.relato?.anexos, 'Relato')
  const etapas = RS[reg.rs]?.etapas || []
  const ids = [...etapas.map((e) => e.id), ...Object.keys(reg.etapas || {}).filter((k) => !etapas.some((e) => e.id === k))]
  for (const id of ids) {
    const d = reg.etapas?.[id]
    if (!d) continue
    const nome = etapas.find((e) => e.id === id)?.nome || id
    for (const v of Object.values(d.valores || {})) {
      if (Array.isArray(v)) for (const x of v) if (typeof x === 'string' && /^foto:[^#]+$/.test(x)) out.push({ id: x, legenda: `${nome}: foto` })
    }
    anexos(d.anexos, nome)
  }
  return out
}

/** Todos os anexos com arquivo guardado (fotos e originais), para o ZIP. */
export function arquivosDoRegistro(reg) {
  const lista = [...(reg.relato?.anexos || []), ...Object.values(reg.etapas || {}).flatMap((d) => d.anexos || [])]
  return lista.map(infoAnexo).filter((a) => a.id)
}

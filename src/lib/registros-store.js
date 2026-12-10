import { useSyncExternalStore } from 'react'
import { RS } from '../data/registros'
import { acharItem, empresa, usuario } from '../data/mock'

/*
 * Registros com fluxo de etapas, guardados no navegador.
 *
 * {
 *   codigo, rs, criadoEm, autor, edificio,
 *   itens: ['EX-014', ...],                 // RS 2 a RS 5
 *   relato: { valores, obs, anexos },
 *   etapas: { intervencao: { valores, obs, anexos, por, em, assinatura? }, ... },
 *   atual: 0,                                // índice da etapa pendente; = nº de etapas quando finalizado
 *   pedidoAssinatura: { nome, em } | null,
 * }
 */

const KEY = 'sa:registros-v2'
const ouvintes = new Set()

const DIA = 24 * 60 * 60 * 1000
const atras = (dias) => new Date(Date.now() - dias * DIA).toISOString()

// Exemplos para as listas não começarem vazias
function exemplos() {
  const base = { autor: usuario.nome, edificio: empresa.nome, pedidoAssinatura: null }
  const etapa = (valores, dias, obs = '') => ({ valores, obs, anexos: [], por: usuario.nome, em: atras(dias) })
  return [
    {
      ...base,
      codigo: 'RS3-0412',
      rs: 'RS3',
      criadoEm: atras(1),
      itens: ['EX-033'],
      relato: { valores: {}, obs: 'Recarga vencida e lacre rompido.', anexos: ['foto-ex033.jpg'] },
      etapas: {},
      atual: 0,
    },
    {
      ...base,
      codigo: 'RS2-0398',
      rs: 'RS2',
      criadoEm: atras(4),
      itens: ['IN-PCF-B'],
      relato: { valores: {}, obs: 'Porta corta-fogo do 2º andar não fecha sozinha.', anexos: [] },
      etapas: {
        intervencao: etapa({ intervencao: { Empresa: 'Portas Seguras Ltda.', Nome: 'André Lima', Função: 'Técnico' } }, 2, 'Mola hidráulica trocada.'),
      },
      atual: 1,
    },
    {
      ...base,
      codigo: 'RS5-0377',
      rs: 'RS5',
      criadoEm: atras(6),
      itens: ['EX-014', 'EX-015'],
      relato: { valores: {}, obs: 'Recarga anual dos extintores do galpão 2.', anexos: [] },
      etapas: {
        intervencao: etapa({ intervencao: { Empresa: 'Extintores Joinville', Nome: 'Paulo Reis', Função: 'Técnico' } }, 5),
        custos: etapa({ custo: '180' }, 4),
      },
      atual: 2,
      pedidoAssinatura: { nome: 'Carla Menezes', em: atras(3) },
    },
    {
      ...base,
      codigo: 'RS10-0350',
      rs: 'RS10',
      criadoEm: atras(20),
      itens: [],
      relato: { valores: { exercicio: 'Simulacro de evacuação do galpão 2', data: atras(20).slice(0, 10), local: 'Galpão 2' }, obs: '', anexos: [] },
      etapas: {
        participantes: etapa({ entidades: 'Brigada interna, Corpo de Bombeiros', participantes: '86' }, 19),
        custos: etapa({ custo: '0' }, 19),
        assinatura: { ...etapa({}, 18), assinatura: { modo: 'presencial', nome: 'Carla Menezes', imagem: '' } },
      },
      atual: 3,
    },
  ]
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(salvo)) return salvo
  } catch {
    // sem armazenamento: usa os exemplos
  }
  return exemplos()
}

let registros = carregar()

function publicar(novos) {
  registros = novos
  try {
    localStorage.setItem(KEY, JSON.stringify(registros))
  } catch {
    // cheio ou bloqueado: continua só em memória
  }
  ouvintes.forEach((f) => f())
}

function assinar(f) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

export function useRegistros() {
  return useSyncExternalStore(assinar, () => registros)
}

export function useRegistro(codigo) {
  return useRegistros().find((r) => r.codigo === codigo)
}

/* ---------- Leitura ---------- */

export function etapasDe(reg) {
  return RS[reg.rs].etapas
}

export function finalizado(reg) {
  return reg.atual >= etapasDe(reg).length
}

export function etapaAtual(reg) {
  return etapasDe(reg)[reg.atual] || null
}

/** Frase curta sobre o que o registro trata, para listas. */
export function resumoItens(reg) {
  if (reg.itens.length) {
    const primeiro = acharItem(reg.itens[0])
    const nome = primeiro ? `${primeiro.id}, ${primeiro.tipo.toLowerCase()}` : reg.itens[0]
    return reg.itens.length === 1 ? nome : `${nome} e mais ${reg.itens.length - 1}`
  }
  const principal = RS[reg.rs].principal
  return reg.relato.valores[principal] || reg.relato.obs || ''
}

/* ---------- Escrita ---------- */

function novoCodigo(rs) {
  let codigo
  do codigo = `${rs}-${String(Math.floor(Math.random() * 9000) + 1000)}`
  while (registros.some((r) => r.codigo === codigo))
  return codigo
}

export function criarRegistro({ rs, itens = [], relato }) {
  const reg = {
    codigo: novoCodigo(rs),
    rs,
    criadoEm: new Date().toISOString(),
    autor: usuario.nome,
    edificio: empresa.nome,
    itens,
    relato,
    etapas: {},
    atual: 0,
    pedidoAssinatura: null,
  }
  publicar([reg, ...registros])
  return reg
}

export function concluirEtapa(codigo, dados) {
  publicar(
    registros.map((r) => {
      if (r.codigo !== codigo || finalizado(r)) return r
      const etapa = etapaAtual(r)
      return {
        ...r,
        etapas: { ...r.etapas, [etapa.id]: { ...dados, por: usuario.nome, em: new Date().toISOString() } },
        atual: r.atual + 1,
      }
    }),
  )
}

export function pedirAssinatura(codigo, nome) {
  publicar(
    registros.map((r) => (r.codigo === codigo ? { ...r, pedidoAssinatura: { nome, em: new Date().toISOString() } } : r)),
  )
}

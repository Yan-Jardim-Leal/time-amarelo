import { useSyncExternalStore } from 'react'
import { equipamentos as seedEquip, instalacoes as seedInst } from '../data/mock'
import { perfilAtivo } from './perfil'
import { operacoesDoTipo, periodo } from '../data/operacoes'

/*
 * Cadastro editável de equipamentos e instalações (os "elementos"), guardado no navegador.
 *
 * {
 *   id, categoria: 'equipamento' | 'instalacao', tipo, detalhe, andar, local, posicao,
 *   operacoes: [{ id, nome, periodicidade, referencia, ultima, proxima }],
 *                                        // cada operação tem o próprio ciclo (meses) e datas AAAA-MM-DD
 *   ultimaInspecao, proximaManutencao,   // derivados das operações: a última feita e a próxima a vencer
 *   periodicidade,                       // derivado: a periodicidade da próxima operação
 *   responsaveis: ['Carla Menezes'],     // vazio = usa os responsáveis padrão dos alertas
 *   alertas: null | [60, 30, 15, 7],     // dias antes do vencimento; null = usa o padrão
 *   planta: { x, y } | null,             // posição na planta do andar (0 a 1)
 *   historico: [{ tipo, em, por, texto }],  // cadastro, edições, inspeções e manutenções
 * }
 */

const KEY = 'sa:elementos-v1'
const KEY_CONFIG = 'sa:alertas-config-v1'
const ouvintes = new Set()

export const DIAS_PADRAO = [60, 30, 15, 7]

/* ---------- Dados iniciais ---------- */

const PERIODICIDADE = {
  Extintor: 12,
  Hidrante: 6,
  'Iluminação de emergência': 6,
  'Detector de fumaça': 6,
  'Acionador manual': 12,
}

// Posições na planta de exemplo de cada andar (frações da largura e da altura)
const POSICOES = {
  'EX-014': [0.3, 0.35],
  'EX-015': [0.12, 0.58],
  'AM-02': [0.48, 0.12],
  'EX-033': [0.64, 0.3],
  'EX-021': [0.86, 0.16],
  'HD-03': [0.3, 0.82],
  'IN-SADI': [0.67, 0.52],
  'IN-RH': [0.88, 0.52],
  'IN-SPK2': [0.08, 0.12],
  'IN-QGBT': [0.94, 0.28],
  'EX-040': [0.3, 0.4],
  'EX-041': [0.66, 0.42],
  'HD-04': [0.1, 0.8],
  'LE-22': [0.88, 0.76],
  'DF-07': [0.82, 0.2],
  'IN-PCF-A': [0.18, 0.7],
  'IN-ILE': [0.05, 0.1],
  'EX-052': [0.14, 0.24],
  'DF-08': [0.42, 0.5],
  'LE-23': [0.88, 0.76],
  'IN-PCF-B': [0.8, 0.7],
  'IN-SIN': [0.6, 0.72],
}

const INST_DATAS = {
  'IN-SADI': ['2026-07-10', '2027-01-10', 6],
  'IN-RH': ['2026-06-20', '2026-12-20', 6],
  'IN-SPK2': ['2026-02-15', '2027-02-15', 12],
  'IN-PCF-A': ['2026-09-05', '2027-03-05', 6],
  'IN-PCF-B': ['2026-06-01', '2026-12-01', 6],
  'IN-QGBT': ['2026-03-30', '2027-03-30', 12],
  'IN-ILE': ['2026-08-18', '2027-02-18', 6],
  'IN-SIN': ['2026-05-12', '2027-05-12', 12],
}

function inicial() {
  const pos = (id) => (POSICOES[id] ? { x: POSICOES[id][0], y: POSICOES[id][1] } : null)
  const base = { responsaveis: [], alertas: null }
  return [
    ...seedEquip.map(({ status: _s, ...e }) => ({
      ...base,
      ...e,
      categoria: 'equipamento',
      periodicidade: PERIODICIDADE[e.tipo] || 12,
      planta: pos(e.id),
      responsaveis: e.tipo === 'Extintor' ? ['Rafael Souza'] : [],
    })),
    ...seedInst.map((e) => ({
      ...base,
      ...e,
      categoria: 'instalacao',
      ultimaInspecao: INST_DATAS[e.id][0],
      proximaManutencao: INST_DATAS[e.id][1],
      periodicidade: INST_DATAS[e.id][2],
      planta: pos(e.id),
    })),
  ]
}

const CONFIG_INICIAL = {
  dias: DIAS_PADRAO,
  responsaveis: ['Carla Menezes', 'Marina Alves'],
  popup: true,
  email: true,
}

function ler(key, padrao) {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return v ?? padrao
  } catch {
    return padrao
  }
}

// Histórico inicial: o cadastro e a última manutenção conhecida
function historicoInicial(e) {
  const h = [{ tipo: 'cadastro', em: '2026-01-15T09:00:00.000Z', por: 'Carla Menezes', texto: 'Cadastrado no sistema.' }]
  if (e.ultimaInspecao) h.push({ tipo: 'manutencao', em: `${e.ultimaInspecao}T10:00:00.000Z`, por: 'Carla Menezes', texto: 'Manutenção periódica realizada.' })
  return h
}

/* ---------- Operações ---------- */

let seq = 0
const novoIdOp = () => `op-${Date.now().toString(36)}${(seq++).toString(36)}`

const p2 = (n) => String(n).padStart(2, '0')
function hojeISO() {
  const d = new Date()
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}
const dataBR = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')

/** Uma operação nova, pronta para o formulário. Sem `ultima`, fica sem data até ser feita. */
export function novaOperacao({ nome = '', periodicidade = 12, referencia = '', ultima = '' } = {}) {
  return { id: novoIdOp(), nome, periodicidade: Number(periodicidade), referencia, ultima, proxima: ultima ? somarMeses(ultima, periodicidade) : '' }
}

/** Operações sugeridas para um tipo, todas contando a partir da mesma data. */
export function operacoesSugeridas(tipo, ultima = '') {
  return operacoesDoTipo(tipo).map((o) => novaOperacao({ ...o, ultima }))
}

// Data mais recente de um ciclo que já passou (supõe que as verificações curtas seguiram em dia)
function ultimoCiclo(iso, meses) {
  const h = hojeISO()
  let d = iso
  for (let i = 0; i < 400 && somarMeses(d, meses) <= h; i++) d = somarMeses(d, meses)
  return d
}

// Cadastros antigos tinham uma só manutenção: ela vira a operação de periodicidade mais próxima
// e as demais operações do tipo são criadas a partir da mesma data.
function operacoesIniciais(e) {
  const p = Number(e.periodicidade) || 12
  const ops = operacoesDoTipo(e.tipo, p)
  const principal = ops.reduce((m, o, i) => (Math.abs(o.periodicidade - p) < Math.abs(ops[m].periodicidade - p) ? i : m), 0)
  return ops.map((o, i) => {
    if (!e.ultimaInspecao) return novaOperacao(o)
    if (i === principal) return { ...novaOperacao({ ...o, ultima: e.ultimaInspecao }), proxima: e.proximaManutencao || somarMeses(e.ultimaInspecao, o.periodicidade) }
    return novaOperacao({ ...o, ultima: o.periodicidade < p ? ultimoCiclo(e.ultimaInspecao, o.periodicidade) : e.ultimaInspecao })
  })
}

/** Garante as operações e recalcula os campos derivados (última feita, próxima a vencer). */
function normalizar(e) {
  const operacoes = e.operacoes || operacoesIniciais(e)
  const prox = operacoes.filter((o) => o.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima))[0]
  const ultimas = operacoes.map((o) => o.ultima).filter(Boolean).sort()
  return {
    ...e,
    operacoes,
    proximaManutencao: prox?.proxima || '',
    ultimaInspecao: ultimas.at(-1) || '',
    periodicidade: prox?.periodicidade ?? operacoes[0]?.periodicidade ?? e.periodicidade,
  }
}

let elementos = (ler(KEY, null) || inicial()).map((e) => normalizar(e.historico ? e : { ...e, historico: historicoInicial(e) }))
let config = { ...CONFIG_INICIAL, ...ler(KEY_CONFIG, {}) }

function gravar() {
  elementos = elementos.map(normalizar)
  try {
    localStorage.setItem(KEY, JSON.stringify(elementos))
    localStorage.setItem(KEY_CONFIG, JSON.stringify(config))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

function assinar(f) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/* ---------- Leitura ---------- */

export function useElementos() {
  return useSyncExternalStore(assinar, () => elementos)
}

export function useConfigAlertas() {
  return useSyncExternalStore(assinar, () => config)
}

export function todosElementos() {
  return elementos
}

export function configAlertas() {
  return config
}

export function acharItem(id) {
  const limpo = String(id || '')
    .replace(/^SA:/i, '')
    .trim()
    .toUpperCase()
  return elementos.find((e) => e.id.toUpperCase() === limpo)
}

export function ondeFica(item) {
  return [item.andar, item.local, item.posicao].filter(Boolean).join(', ')
}

const ORDEM_ANDAR = ['Subsolo', 'Térreo', '1º andar', '2º andar', '3º andar', '4º andar']

export function ordenarAndares(lista) {
  return [...new Set(lista)].sort((a, b) => {
    const ia = ORDEM_ANDAR.indexOf(a)
    const ib = ORDEM_ANDAR.indexOf(b)
    if (ia < 0 && ib < 0) return a.localeCompare(b)
    if (ia < 0) return 1
    if (ib < 0) return -1
    return ia - ib
  })
}

export function andaresDe(lista) {
  return ordenarAndares(lista.map((e) => e.andar).filter(Boolean))
}

/** Dias até a próxima manutenção (negativo = vencida). */
export function diasAte(iso) {
  if (!iso) return Infinity
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const alvo = new Date(`${iso}T00:00:00`)
  return Math.round((alvo - hoje) / 86400000)
}

// Quanto antes do vencimento a operação passa a pedir atenção: 30 dias,
// ou um quarto do ciclo nas operações curtas (o teste mensal não fica sempre em "atenção")
const janela = (meses) => Math.min(30, Math.round(Number(meses || 12) * 30 * 0.25))

export function statusOp(op) {
  if (!op.proxima) return 'ok'
  const d = diasAte(op.proxima)
  if (d < 0) return 'vencido'
  if (d <= janela(op.periodicidade)) return 'pendente'
  return 'ok'
}

const PESO = { ok: 0, pendente: 1, vencido: 2 }

/** O pior estado entre as operações do elemento. */
export function statusDe(el) {
  return (el.operacoes || []).reduce((pior, o) => {
    const st = statusOp(o)
    return PESO[st] > PESO[pior] ? st : pior
  }, 'ok')
}

/** A próxima operação a vencer (ou a primeira, se nenhuma tem data). */
export function proximaOperacao(el) {
  const ops = el.operacoes || []
  return ops.filter((o) => o.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima))[0] || ops[0] || null
}

/** Fração do ciclo já percorrida (0 logo depois de feita, 1 no vencimento, >1 em atraso). */
export function progressoCiclo(op) {
  if (!op.ultima || !op.proxima) return null
  const ini = new Date(`${op.ultima}T00:00:00`)
  const fim = new Date(`${op.proxima}T00:00:00`)
  const total = fim - ini
  if (total <= 0) return 1
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return Math.max(0, (hoje - ini) / total)
}

export function alertasDe(el) {
  return el.alertas ?? config.dias
}

export function responsaveisDe(el) {
  return el.responsaveis?.length ? el.responsaveis : config.responsaveis
}

const dm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

/** Operações vencidas ou perto de vencer, de todos os elementos, mais urgentes primeiro. */
export function pendenciasDe(lista) {
  return lista
    .flatMap((e) => (e.operacoes || []).filter((o) => statusOp(o) !== 'ok').map((o) => ({ e, o, d: diasAte(o.proxima) })))
    .sort((a, b) => a.d - b.d)
    .map(({ e, o, d }) => {
      const nome = `${e.tipo.toLowerCase()} ${e.id}`
      return {
        id: `${e.id}:${o.id}`,
        elemento: e.id,
        nivel: d < 0 ? 'critico' : 'atencao',
        titulo: `${o.nome} de ${nome}: ${d < 0 ? 'fora do prazo' : d === 0 ? 'vence hoje' : `vence em ${d} ${d === 1 ? 'dia' : 'dias'}`}`,
        local: ondeFica(e),
        prazo: d < 0 ? `Venceu em ${dm(o.proxima)}` : `Vence em ${dm(o.proxima)}`,
        descricao: [
          d < 0 ? 'Fora do prazo. Faça a operação e registre quando for feita.' : 'Agende com a empresa responsável antes do vencimento.',
          o.referencia && `Referência: ${o.referencia}.`,
        ]
          .filter(Boolean)
          .join(' '),
      }
    })
}

/* ---------- Escrita ---------- */

export function somarMeses(iso, meses) {
  const d = new Date(`${iso}T00:00:00`)
  d.setMonth(d.getMonth() + Number(meses || 0))
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Cria ou atualiza. `idAntigo` permite trocar o código de um elemento existente. */
function evento(tipo, texto) {
  return { tipo, em: new Date().toISOString(), por: perfilAtivo().nome, texto }
}

const comEvento = (e, ev) => ({ ...e, historico: [...(e.historico || []), ev] })

/**
 * Cria ou atualiza. `idAntigo` permite trocar o código de um elemento existente.
 * Com `registrar`, a alteração entra no histórico do equipamento (cadastro e edição pelo formulário).
 */
export function salvarElemento(el, idAntigo = el.id, { registrar = false } = {}) {
  const atual = elementos.find((e) => e.id === idAntigo)
  if (atual) {
    elementos = elementos.map((e) => {
      if (e.id !== idAntigo) return e
      const novo = { ...e, ...el }
      if (!registrar) return novo
      const partes = ['Cadastro alterado.']
      if (idAntigo !== el.id) partes.push(`Código trocado de ${idAntigo} para ${el.id}.`)
      partes.push(...mudancasOperacoes(e.operacoes, novo.operacoes))
      return comEvento(novo, evento('edicao', partes.join(' ')))
    })
  } else {
    elementos = [...elementos, { ...el, historico: [evento('cadastro', 'Cadastrado no sistema.')] }]
  }
  gravar()
}

/** Inspeção de rotina feita na leitura do QR (não muda as datas de manutenção). */
export function registrarInspecao(id, texto = 'Inspeção de rotina: em ordem.') {
  elementos = elementos.map((e) => (e.id === id ? comEvento(e, evento('inspecao', texto)) : e))
  gravar()
}

export function removerElemento(id) {
  elementos = elementos.filter((e) => e.id !== id)
  gravar()
}

export function posicionar(id, planta) {
  elementos = elementos.map((e) => (e.id === id ? { ...e, planta } : e))
  gravar()
}

/** Texto das mudanças nas operações, para o histórico do elemento. */
function mudancasOperacoes(antes = [], depois = []) {
  const txt = []
  for (const o of depois) {
    const a = antes.find((x) => x.id === o.id)
    if (!a) {
      txt.push(`Operação nova: ${o.nome}, ${periodo(o.periodicidade)}.`)
      continue
    }
    const m = []
    if (a.nome !== o.nome) m.push(`passou a se chamar ${o.nome}`)
    if (Number(a.periodicidade) !== Number(o.periodicidade)) m.push(`de ${periodo(a.periodicidade)} para ${periodo(o.periodicidade)}`)
    if ((a.referencia || '') !== (o.referencia || '')) m.push(o.referencia ? `referência ${o.referencia}` : 'sem referência')
    if ((a.ultima || '') !== (o.ultima || '')) m.push(`última feita em ${dataBR(o.ultima) || 'data apagada'}`)
    if (m.length) txt.push(`${a.nome}: ${m.join(', ')}.`)
  }
  for (const a of antes) if (!depois.some((o) => o.id === a.id)) txt.push(`Operação removida: ${a.nome}.`)
  return txt
}

/**
 * Registra uma operação feita em vários elementos de uma vez (um RS 4 ou RS 5 com um só relatório).
 * A operação é achada pelo nome em cada elemento; quando existe, a próxima data é recalculada.
 * Cada elemento guarda no histórico o código do registro e os outros itens do mesmo relatório,
 * e o relatório em si fica só no registro.
 */
export function registrarOperacao(ids, nomeOp, data, { registro, relatorio, resultados = {} } = {}) {
  const alvo = String(nomeOp || '').trim().toLowerCase()
  elementos = elementos.map((e) => {
    if (!ids.includes(e.id)) return e
    const op = e.operacoes.find((o) => o.nome.toLowerCase() === alvo)
    const proxima = op ? somarMeses(data, op.periodicidade) : ''
    const resultado = resultados[e.id]
    const texto = [
      `${nomeOp || 'Manutenção'} feita em ${dataBR(data)}.`,
      resultado && `Resultado: ${resultado.toLowerCase()}.`,
      op && `Próxima em ${dataBR(proxima)}.`,
    ]
      .filter(Boolean)
      .join(' ')
    return comEvento(op ? { ...e, operacoes: e.operacoes.map((o) => (o === op ? { ...o, ultima: data, proxima } : o)) } : e, {
      ...evento('manutencao', texto),
      registro,
      relatorio,
      resultado,
      junto: ids.filter((x) => x !== e.id),
    })
  })
  gravar()
}

/**
 * Posiciona na planta do andar os equipamentos cujo código aparece na prancha.
 * Códigos sem cadastro ou cadastrados em outro andar são devolvidos para avisar.
 */
export function posicionarPorCodigos(andar, marcadores) {
  const posicionados = []
  const semCadastro = []
  const outroAndar = []
  const vistos = new Set()
  for (const m of marcadores) {
    if (vistos.has(m.codigo)) continue
    vistos.add(m.codigo)
    const el = elementos.find((e) => e.id.toUpperCase() === m.codigo)
    if (!el) semCadastro.push(m.codigo)
    else if (el.andar !== andar) outroAndar.push(m.codigo)
    else posicionados.push({ id: el.id, x: m.x, y: m.y })
  }
  if (posicionados.length) {
    const pos = Object.fromEntries(posicionados.map((p) => [p.id, { x: p.x, y: p.y }]))
    elementos = elementos.map((e) => (pos[e.id] ? { ...e, planta: pos[e.id] } : e))
    gravar()
  }
  return { posicionados: posicionados.map((p) => p.id), semCadastro, outroAndar }
}

/** Cadastra vários de uma vez (importação do quantitativo); se o código existe, atualiza. */
export function salvarVarios(lista, origem = 'do quantitativo') {
  const porId = Object.fromEntries(lista.map((e) => [e.id, e]))
  elementos = [
    ...elementos.map((e) => (porId[e.id] ? comEvento({ ...e, ...porId[e.id] }, evento('edicao', `Atualizado pela importação ${origem}.`)) : e)),
    ...lista.filter((e) => !elementos.some((x) => x.id === e.id)).map((e) => ({ ...e, historico: [evento('cadastro', `Cadastrado pela importação ${origem}.`)] })),
  ]
  gravar()
}

export function salvarConfigAlertas(novo) {
  config = { ...config, ...novo }
  gravar()
}

/**
 * Equipamentos e sistemas lidos do MAP. `substituir` (primeiro acesso) troca o cadastro todo e
 * devolve o mapa código antigo → novo do mesmo tipo, para os registros existentes continuarem
 * ligados; sem ele, os itens entram junto com os que já existem.
 */
export function importarElementos(novos, { substituir = false } = {}) {
  const ev = (texto) => [evento('cadastro', texto)]
  const prontos = novos.map((e) => ({ ...e, historico: ev('Cadastrado pela importação do MAP.') }))
  const mapa = {}
  if (substituir) {
    const usados = {}
    for (const e of elementos) {
      const mesmos = prontos.filter((n) => n.tipo === e.tipo)
      const fonte = mesmos.length ? mesmos : prontos.filter((n) => n.categoria === e.categoria)
      if (!fonte.length) continue
      const k = (usados[e.tipo] = (usados[e.tipo] ?? -1) + 1)
      mapa[e.id] = fonte[k % fonte.length].id
    }
    elementos = prontos
  } else {
    elementos = [...elementos, ...prontos]
  }
  gravar()
  return mapa
}

/**
 * Apresentação: troca os equipamentos pelos detectados no projeto enviado.
 * As instalações continuam (são do edifício todo), mas passam para os novos pisos.
 * Devolve o mapa código antigo → novo, para os registros existentes continuarem ligados.
 */
export function carregarEdificio(novos, andares) {
  const antigos = elementos.filter((e) => e.categoria === 'equipamento')
  const andaresAntigos = andaresDe(elementos)
  // Cada equipamento antigo vira um novo do mesmo tipo (ou qualquer um, se o tipo não existe mais)
  const mapa = {}
  const usados = {}
  for (const e of antigos) {
    const mesmos = novos.filter((n) => n.tipo === e.tipo)
    const fonte = mesmos.length ? mesmos : novos
    const k = (usados[e.tipo] = (usados[e.tipo] ?? -1) + 1)
    mapa[e.id] = fonte[k % fonte.length].id
  }
  const instalacoes = elementos
    .filter((e) => e.categoria === 'instalacao')
    .map((e) => ({ ...e, andar: andares[Math.max(0, andaresAntigos.indexOf(e.andar)) % andares.length], planta: null }))
  elementos = [...novos, ...instalacoes]
  gravar()
  return mapa
}

import { useSyncExternalStore } from 'react'
import { RS, termos } from '../data/registros'
import { empresa, perfis } from '../data/mock'
import { acharItem, registrarOperacao } from './elementos-store'
import { perfilAtivo } from './perfil'
import { identificacao } from './map-store'

/*
 * Registros com fluxo de etapas, guardados no navegador.
 *
 * {
 *   codigo, rs, criadoEm, autor, edificio,
 *   itens: ['EX-014', ...],                 // RS 2 a RS 5
 *   relato: { valores, obs, anexos },
 *   etapas: { intervencao: { valores, obs, anexos, por, em, assinatura? }, ... },
 *   atual: 0,                                // índice da etapa pendente; = nº de etapas quando finalizado
 *   assinantes: [{ nome, papel, pedidoEm, assinado: { modo, imagem, em } | null }],
 *   eventos: [{ tipo, em, por, texto }],  // movimentações do documento, da mais antiga à mais nova
 *   origem: { codigo, regra, base } | null,  // registro que gerou este (atos em cadeia, src/lib/atos.js)
 *   derivados: [{ codigo, regra, base }],   // registros gerados a partir deste
 * }
 *
 * A etapa de assinatura termina quando todos os assinantes escolhidos assinam no app,
 * ou quando um documento assinado à mão no papel é anexado.
 */

const KEY = 'sa:registros-v4'
const ouvintes = new Set()

const DIA = 24 * 60 * 60 * 1000
const atras = (dias) => new Date(Date.now() - dias * DIA).toISOString()

// Exemplos para as listas não começarem vazias
function exemplos() {
  const eu = perfis[0].nome
  const base = { autor: eu, edificio: empresa.nome, assinantes: [] }
  const etapa = (valores, dias, obs = '') => ({ valores, obs, anexos: [], por: eu, em: atras(dias) })
  const assinante = (i, pedidoDias, assinado = null) => ({ ...perfis[i], pedidoEm: atras(pedidoDias), assinado })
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
      assinantes: [assinante(1, 3), assinante(0, 3)],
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
        assinatura: { ...etapa({}, 18), modo: 'digital' },
      },
      atual: RS.RS10.etapas.length,
      assinantes: [assinante(1, 19, { modo: 'presencial', imagem: '', em: atras(18) })],
    },
    {
      ...base,
      codigo: 'RS10-0431',
      rs: 'RS10',
      criadoEm: atras(2),
      itens: [],
      relato: { valores: { exercicio: 'Simulacro de incêndio no refeitório', data: atras(-6).slice(0, 10), local: 'Refeitório, 2º andar' }, obs: 'Turno B inteiro participa.', anexos: [] },
      etapas: {},
      atual: 0,
    },
  ]
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(salvo)) return salvo.map((r) => (r.eventos ? r : { ...r, eventos: eventosIniciais(r) }))
  } catch {
    // sem armazenamento: usa os exemplos
  }
  return exemplos().map((r) => ({ ...r, eventos: eventosIniciais(r) }))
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

/* ---------- Lixeira ---------- */

// Registros excluídos ficam aqui até serem restaurados ou apagados de vez.
// Cada um guarda { ...registro, excluido: { em, por, motivo } }.
const KEY_LIXEIRA = 'sa:lixeira-v1'
let lixeira = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY_LIXEIRA)) || []
  } catch {
    return []
  }
})()

function publicarLixeira(nova) {
  lixeira = nova
  try {
    localStorage.setItem(KEY_LIXEIRA, JSON.stringify(lixeira))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function useLixeira() {
  return useSyncExternalStore(assinar, () => lixeira)
}

/**
 * Tira o registro das listas, das exportações e dos alertas e põe na lixeira, com o motivo.
 * O registro de origem e os derivados ganham uma movimentação contando a exclusão.
 */
export function excluirRegistro(codigo, motivo) {
  const reg = registros.find((r) => r.codigo === codigo)
  if (!reg) return false
  const excluido = { em: new Date().toISOString(), por: perfilAtivo().nome, motivo: motivo.trim() }
  const ligados = new Set([reg.origem?.codigo, ...(reg.derivados || []).map((d) => d.codigo)].filter(Boolean))
  publicar(
    registros
      .filter((r) => r.codigo !== codigo)
      .map((r) => (ligados.has(r.codigo) ? comEventos(r, evento('exclusao', `${codigo} (ligado a este) foi para a lixeira: ${excluido.motivo}.`)) : r)),
  )
  publicarLixeira([{ ...comEventos(reg, evento('exclusao', `Excluído: ${excluido.motivo}.`)), excluido }, ...lixeira])
  return true
}

export function restaurarRegistro(codigo) {
  const reg = lixeira.find((r) => r.codigo === codigo)
  if (!reg) return false
  const { excluido, ...resto } = reg
  publicarLixeira(lixeira.filter((r) => r.codigo !== codigo))
  publicar([comEventos(resto, evento('restaurado', `Restaurado da lixeira (excluído em ${excluido.em.slice(0, 10).split('-').reverse().join('/')} por ${excluido.por}).`)), ...registros])
  return true
}

/** Apaga de vez. Devolve as chaves dos arquivos (fotos e anexos) que deixam de ser usados. */
export function apagarDeVez(codigo) {
  const reg = lixeira.find((r) => r.codigo === codigo)
  if (!reg) return []
  publicarLixeira(lixeira.filter((r) => r.codigo !== codigo))
  const textos = [...(reg.relato?.anexos || []), ...Object.values(reg.etapas || {}).flatMap((d) => [...(d.anexos || []), ...Object.values(d.valores || {}).flat()])]
  return [...new Set(textos.filter((x) => typeof x === 'string').map((x) => x.match(/^((?:foto|arq):[^#]+)/)?.[1]).filter(Boolean))]
}

/** Todos os registros ativos (fora dos componentes, ex.: backup). */
export function todosRegistros() {
  return registros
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

/* ---------- Movimentações ---------- */

const nomes = (lista) => (lista.length <= 1 ? lista.join('') : `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`)

function evento(tipo, texto, por = perfilAtivo().nome, em = new Date().toISOString()) {
  return { tipo, em, por, texto }
}

/** Reconstrói as movimentações de um registro que ainda não as tinha (exemplos e dados antigos). */
function eventosIniciais(r) {
  const etapas = RS[r.rs].etapas
  const T = termos(r.rs)
  const ev = [evento('criado', `Relato enviado. Entrou em Pendentes: ${etapas[0].nome.toLowerCase()}.`, r.autor, r.criadoEm)]
  etapas.forEach((e, i) => {
    const d = r.etapas[e.id]
    if (!d || e.assinatura) return
    const prox = etapas[i + 1]
    ev.push(evento('etapa', `Etapa de ${e.nome.toLowerCase()} concluída. Passou para ${prox.nome.toLowerCase()}.`, d.por, d.em))
  })
  for (const a of r.assinantes || []) {
    if (a.pedidoEm) ev.push(evento('pedido', `Pedido de ${T.nome.toLowerCase()} enviado a ${a.nome}.`, r.autor, a.pedidoEm))
    if (a.assinado) ev.push(evento('assinatura', `${a.nome} ${T.passado} ${a.assinado.modo === 'papel' ? 'no papel' : 'no app'}.`, a.nome, a.assinado.em))
  }
  if (r.atual >= etapas.length) {
    const d = r.etapas.assinatura
    ev.push(evento('finalizado', 'Registro finalizado.', d?.por || r.autor, d?.em || r.criadoEm))
  }
  return ev.sort((a, b) => a.em.localeCompare(b.em))
}

const comEventos = (r, ...novos) => ({ ...r, eventos: [...(r.eventos || []), ...novos] })

/** Para ações fora do store, como exportar o PDF ou imprimir. */
export function registrarEvento(codigo, tipo, texto) {
  publicar(registros.map((r) => (r.codigo === codigo ? comEventos(r, evento(tipo, texto)) : r)))
}

/* ---------- Escrita ---------- */

function novoCodigo(rs) {
  let codigo
  do codigo = `${rs}-${String(Math.floor(Math.random() * 9000) + 1000)}`
  while (registros.some((r) => r.codigo === codigo))
  return codigo
}

/**
 * Cria um registro. Nos atos em cadeia, `origem` liga ao registro que o gerou (que ganha o derivado)
 * e `etapas` já vem com as etapas que o ato preencheu (ex.: a intervenção copiada da anomalia).
 */
export function criarRegistro({ rs, itens = [], relato, origem = null, etapas = {} }) {
  const prontas = RS[rs].etapas.filter((e) => etapas[e.id]).length
  const prox = RS[rs].etapas[prontas]
  const eventos = [evento('criado', `Relato enviado. Entrou em Pendentes: ${prox ? prox.nome.toLowerCase() : 'finalizado'}.`)]
  if (origem) eventos.push(evento('origem', `Gerado a partir de ${origem.codigo}: ${origem.motivo || origem.regra}. ${origem.base}.`))
  const reg = {
    codigo: novoCodigo(rs),
    rs,
    criadoEm: new Date().toISOString(),
    autor: perfilAtivo().nome,
    edificio: identificacao().nome,
    itens,
    relato,
    etapas,
    atual: prontas,
    assinantes: [],
    origem: origem ? { codigo: origem.codigo, regra: origem.regra, base: origem.base, motivo: origem.motivo } : null,
    derivados: [],
    eventos,
  }
  const pai = origem && registros.find((r) => r.codigo === origem.codigo)
  publicar([
    reg,
    ...registros.map((r) =>
      r === pai
        ? comEventos(
            { ...r, derivados: [...(r.derivados || []), { codigo: reg.codigo, regra: origem.regra, base: origem.base, motivo: origem.motivo }] },
            evento('derivado', `Gerou ${reg.codigo} (${RS[rs].titulo.toLowerCase()}): ${origem.motivo || origem.regra}.`),
          )
        : r,
    ),
  ])
  return reg
}

/** Registro atual pelo código (fora dos componentes). */
export function registroPorCodigo(codigo) {
  return registros.find((r) => r.codigo === codigo) || null
}

/** Marca as propostas de atos em cadeia já decididas (feitas ou dispensadas), para não voltarem. */
export function decidirAtos(codigo, chaves) {
  publicar(registros.map((r) => (r.codigo === codigo ? { ...r, atosDecididos: [...new Set([...(r.atosDecididos || []), ...chaves])] } : r)))
}

/** Anota no registro que um ato em cadeia foi dispensado ou agendou um prazo. */
export function anotarAto(codigo, texto) {
  registrarEvento(codigo, 'ato', texto)
}

export function concluirEtapa(codigo, dados) {
  const reg = registros.find((r) => r.codigo === codigo)
  // Manutenção (RS 4 e RS 5): a intervenção registrada atualiza a operação em todos os itens
  if (reg && !finalizado(reg) && ['RS4', 'RS5'].includes(reg.rs) && etapaAtual(reg).id === 'intervencao') {
    const d = new Date()
    const hojeISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    registrarOperacao(reg.itens, reg.relato.valores?.operacao, dados.valores?.dataOperacao || hojeISO, {
      registro: reg.codigo,
      relatorio: dados.valores?.refRelatorio?.trim() || '',
      resultados: dados.valores?.resultados,
    })
  }
  publicar(
    registros.map((r) => {
      if (r.codigo !== codigo || finalizado(r)) return r
      const etapa = etapaAtual(r)
      const prox = etapasDe(r)[r.atual + 1]
      return comEventos(
        {
          ...r,
          etapas: { ...r.etapas, [etapa.id]: { ...dados, por: perfilAtivo().nome, em: new Date().toISOString() } },
          atual: r.atual + 1,
        },
        evento('etapa', `Etapa de ${etapa.nome.toLowerCase()} concluída. ${prox ? `Passou para ${prox.nome.toLowerCase()}.` : 'Registro finalizado.'}`),
      )
    }),
  )
}

/* ---------- Assinaturas ---------- */

function alterar(codigo, f) {
  publicar(registros.map((r) => (r.codigo === codigo ? f(r) : r)))
}

const agoraISO = () => new Date().toISOString()

/** Fecha a etapa de assinatura e finaliza o registro. */
function fecharAssinatura(r, dados) {
  return comEventos(
    {
      ...r,
      etapas: { ...r.etapas, assinatura: { valores: {}, obs: '', anexos: [], ...dados, por: perfilAtivo().nome, em: agoraISO() } },
      atual: r.atual + 1,
    },
    evento('finalizado', dados.modo === 'papel' ? `Registro finalizado com o documento ${termos(r.rs).feito} no papel.` : 'Registro finalizado.'),
  )
}

export function assinaturaPronta(reg) {
  return reg.assinantes.length > 0 && reg.assinantes.every((a) => a.assinado)
}

export function alternarAssinante(codigo, perfil) {
  alterar(codigo, (r) => {
    const ja = r.assinantes.find((a) => a.nome === perfil.nome)
    if (ja?.assinado) return r
    return comEventos(
      {
        ...r,
        assinantes: ja
          ? r.assinantes.filter((a) => a.nome !== perfil.nome)
          : [...r.assinantes, { nome: perfil.nome, papel: perfil.papel, pedidoEm: null, assinado: null }],
      },
      evento('assinantes', `${perfil.nome} ${ja ? 'saiu da' : 'entrou na'} lista de quem ${termos(r.rs).verbo === 'assinar' ? 'assina' : 'rubrica'}.`),
    )
  })
}

/** Envia o pedido a todos os assinantes escolhidos que ainda não receberam. Devolve quantos. */
export function enviarPedidos(codigo) {
  const reg = registros.find((r) => r.codigo === codigo)
  const novos = reg.assinantes.filter((a) => !a.pedidoEm && !a.assinado).length
  const quem = reg.assinantes.filter((a) => !a.pedidoEm && !a.assinado).map((a) => a.nome)
  alterar(codigo, (r) =>
    comEventos(
      { ...r, assinantes: r.assinantes.map((a) => (a.pedidoEm || a.assinado ? a : { ...a, pedidoEm: agoraISO() })) },
      evento('pedido', `Pedido de ${termos(r.rs).nome.toLowerCase()} enviado a ${nomes(quem)}.`),
    ),
  )
  return novos
}

/** Registra a assinatura de uma pessoa. Se for a última, o registro é finalizado. */
export function assinarComo(codigo, nome, imagem, modo = 'presencial') {
  alterar(codigo, (r) => {
    const atualizado = comEventos(
      { ...r, assinantes: r.assinantes.map((a) => (a.nome === nome ? { ...a, assinado: { modo, imagem, em: agoraISO() } } : a)) },
      evento('assinatura', `${nome} ${termos(r.rs).passado} no app.`, nome),
    )
    return assinaturaPronta(atualizado) ? fecharAssinatura(atualizado, { modo: 'digital' }) : atualizado
  })
}

/** Finaliza com o documento impresso, assinado à mão e digitalizado. */
export function finalizarComPapel(codigo, anexos) {
  alterar(codigo, (r) =>
    fecharAssinatura(
      {
        ...r,
        assinantes: r.assinantes.map((a) => (a.assinado ? a : { ...a, assinado: { modo: 'papel', imagem: '', em: agoraISO() } })),
      },
      { modo: 'papel', anexos },
    ),
  )
}

/** Registros esperando a assinatura de uma pessoa (pedido enviado e ainda não assinado). */
export function paraAssinar(lista, nome) {
  return lista.filter(
    (r) => !finalizado(r) && etapaAtual(r).assinatura && r.assinantes.some((a) => a.nome === nome && a.pedidoEm && !a.assinado),
  )
}

/** Registros que a pessoa já assinou. */
export function assinadosPor(lista, nome) {
  return lista.filter((r) => r.assinantes.some((a) => a.nome === nome && a.assinado))
}

/** Troca códigos de itens nos registros (usado quando o cadastro de equipamentos é substituído). */
export function remapearItens(mapa) {
  publicar(registros.map((r) => (r.itens.some((i) => mapa[i]) ? { ...r, itens: r.itens.map((i) => mapa[i] || i) } : r)))
}

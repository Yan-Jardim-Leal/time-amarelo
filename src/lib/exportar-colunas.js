import { MOEDA, RS, termos } from '../data/registros'
import { acharItem, ondeFica } from './elementos-store'
import { etapaAtual, finalizado } from './registros-store'
import { dataBR, dataHoraBR, textoNaoConformidades, textoResultados } from './formatar'
import { nomeAnexo } from './anexos'

/*
 * Colunas de cada RS na exportação, seguindo a lista de campos do RS 1 ao RS 10.
 * Cada registro vira uma linha. Antes dos campos vêm o código do registro e a situação.
 */

/* ---------- Leitura dos dados de um registro ---------- */

const v = (r, k) => r.relato.valores?.[k] ?? ''
const etapa = (r, id) => r.etapas?.[id] || null
const ev = (r, id, k) => etapa(r, id)?.valores?.[k] ?? ''
const parte = (r, id, k, p) => ev(r, id, k)?.[p] ?? ''

/** Data do registro: a informada no relato ou, sem ela, a de abertura. */
export function dataDoRegistro(r) {
  return (v(r, 'data') || v(r, 'inicio') || r.criadoEm || '').slice(0, 10)
}

function situacao(r) {
  return finalizado(r) ? 'Finalizado' : `Pendente: ${etapaAtual(r).nome.toLowerCase()}`
}

function itens(r) {
  return r.itens
    .map((id) => {
      const it = acharItem(id)
      return it ? `${id} (${it.tipo}${it.detalhe ? `, ${it.detalhe}` : ''})` : id
    })
    .join('; ')
}

function localItens(r) {
  return [...new Set(r.itens.map((id) => acharItem(id)).filter(Boolean).map(ondeFica))].join('; ')
}

function custo(r) {
  const c = ev(r, 'custos', 'custo')
  return c === '' ? '' : Number(c)
}

/** Observações de todas as etapas (a do relato entra quando não é o campo principal). */
function observacoes(r, incluirRelato = true) {
  const partes = []
  if (incluirRelato && r.relato.obs) partes.push(r.relato.obs)
  for (const e of RS[r.rs].etapas) {
    const d = etapa(r, e.id)
    if (d?.obs) partes.push(`${e.nome}: ${d.obs}`)
  }
  return partes.join(' | ')
}

function anexos(r) {
  const nomes = [...(r.relato.anexos || [])].map(nomeAnexo)
  let fotos = 0
  for (const d of Object.values(r.etapas || {})) {
    nomes.push(...(d.anexos || []).map(nomeAnexo))
    for (const x of Object.values(d.valores || {})) if (Array.isArray(x) && String(x[0]).startsWith('foto:')) fotos += x.length
  }
  if (fotos) nomes.push(`${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`)
  return nomes.join('; ')
}

/** Quem rubricou (ou assinou, no RS 7) e como; ou o que ainda falta. */
function rubrica(r) {
  const T = termos(r.rs)
  if (!r.assinantes?.length) return finalizado(r) ? T.Feito : 'Pendente'
  return r.assinantes
    .map((a) =>
      a.assinado
        ? `${a.nome} (${a.assinado.modo === 'papel' ? 'papel' : 'app'}, ${dataBR(a.assinado.em)})`
        : `${a.nome} (${a.pedidoEm ? 'aguardando' : 'pedido não enviado'})`,
    )
    .join('; ')
}

function refRelatorio(r, ...extras) {
  return [...extras.filter(Boolean), r.codigo].join(', ')
}

/* ---------- Colunas ---------- */

// tipo: 'data' | 'moeda' | 'numero' | texto (padrão). largura: proporção aproximada.
const col = (titulo, valor, tipo, largura = 1) => ({ titulo, valor, tipo, largura })

const BASE = [col('Código', (r) => r.codigo, null, 0.9), col('Situação', situacao, null, 1.1)]
const DATA = col('Data', dataDoRegistro, 'data', 1)
const CUSTO = col('Custo', custo, 'moeda', 0.95)
const OBS = col('Observações', (r) => observacoes(r), null, 2)
// A coluna de rubrica (ou assinatura) ganha as miniaturas desenhadas no PDF
const RUBRICA = { ...col('Rubrica', rubrica, null, 1.6), rubrica: true }

const anomaliaOuAcao = (titulo, rotuloItem) => [
  col(rotuloItem, itens, null, 1.8),
  DATA,
  col('Ref. Relatório', (r) => refRelatorio(r), null, 0.9),
  col(titulo, (r) => r.relato.obs, null, 2),
  col('Local', localItens, null, 1.5),
  col('Intervenção: Empresa', (r) => parte(r, 'intervencao', 'intervencao', 'Empresa'), null, 1.2),
  col('Intervenção: Nome', (r) => parte(r, 'intervencao', 'intervencao', 'Nome'), null, 1.1),
  col('Intervenção: Função', (r) => parte(r, 'intervencao', 'intervencao', 'Função'), null, 1.1),
  CUSTO,
  col('Observações', (r) => observacoes(r, false), null, 1.4),
  RUBRICA,
]

// Manutenções: a operação feita, o resultado de cada item e o relatório (um só para todos os itens)
function acao(rotuloItem) {
  const c = anomaliaOuAcao('Ação', rotuloItem)
  c[2] = col('Ref. Relatório', (r) => refRelatorio(r, ev(r, 'intervencao', 'refRelatorio')), null, 1.1)
  c.splice(3, 0, col('Operação', (r) => v(r, 'operacao'), null, 1.2), col('Resultado', (r) => textoResultados(ev(r, 'intervencao', 'resultados')), null, 1.4))
  return c
}

export const COLUNAS = {
  RS1: [
    DATA,
    col('Ref. Relatório', (r) => refRelatorio(r, v(r, 'tipoRelatorio'), ev(r, 'entidade', 'refRelatorio')), null, 1.3),
    col('Outros anexos', anexos, null, 1.3),
    col('Entidade', (r) => parte(r, 'entidade', 'responsavel', 'Entidade'), null, 1.2),
    col('Nome', (r) => parte(r, 'entidade', 'responsavel', 'Nome')),
    col('Função', (r) => parte(r, 'entidade', 'responsavel', 'Função')),
    col('Não conformidades e prazos', (r) => textoNaoConformidades(ev(r, 'entidade', 'naoConformidades')), null, 1.8),
    CUSTO,
    OBS,
    RUBRICA,
  ],
  RS2: (() => {
    const c = anomaliaOuAcao('Anomalia', 'Instalação')
    c.splice(4, 0, col('Impacto', (r) => v(r, 'impacto'), null, 0.85), col('Prazo', (r) => v(r, 'prazo'), 'data', 1))
    return c
  })(),
  RS3: (() => {
    const c = anomaliaOuAcao('Anomalia', 'Equipamento')
    c.splice(4, 0, col('Impacto', (r) => v(r, 'impacto'), null, 0.85), col('Prazo', (r) => v(r, 'prazo'), 'data', 1))
    return c
  })(),
  RS4: acao('Instalação'),
  RS5: acao('Equipamento'),
  RS6: [
    col('Início', (r) => (v(r, 'inicio') ? dataHoraBR(v(r, 'inicio')) : ''), null, 1.1),
    col('Fim', (r) => (ev(r, 'conclusao', 'fim') ? dataHoraBR(ev(r, 'conclusao', 'fim')) : ''), null, 1.1),
    col('Modificação / Alteração / Trabalhos perigosos', (r) => [v(r, 'tipoTrabalho'), r.relato.obs].filter(Boolean).join(': '), null, 1.8),
    col('Local', (r) => v(r, 'local'), null, 1.2),
    col('Intervenção: Entidade', (r) => parte(r, 'intervencao', 'intervencao', 'Entidade'), null, 1.2),
    col('Intervenção: Nome', (r) => parte(r, 'intervencao', 'intervencao', 'Nome')),
    col('Intervenção: Função', (r) => parte(r, 'intervencao', 'intervencao', 'Função')),
    CUSTO,
    RUBRICA,
  ],
  RS7: [
    col('Descrição da ocorrência', (r) => r.relato.obs, null, 2.2),
    col('Medidas preventivas', (r) => ev(r, 'medidas', 'preventivas'), null, 1.8),
    col('Ações corretivas da ocorrência', (r) => ev(r, 'medidas', 'corretivas'), null, 1.8),
    DATA,
    { ...col('Assinatura', rubrica, null, 1.8), rubrica: true },
  ],
  RS8: [
    col('Início', (r) => (v(r, 'inicio') ? dataHoraBR(v(r, 'inicio')) : ''), null, 1.1),
    col('Fim', (r) => (ev(r, 'conclusao', 'fim') ? dataHoraBR(ev(r, 'conclusao', 'fim')) : ''), null, 1.1),
    col('Intervenção / Emergência', (r) => v(r, 'tipoIntervencao'), null, 1.1),
    col('Ref. Relatório', (r) => refRelatorio(r, ev(r, 'conclusao', 'refRelatorio')), null, 1.1),
    col('Local', (r) => v(r, 'local'), null, 1.2),
    RUBRICA,
  ],
  RS9: [
    DATA,
    col('Ref. Relatório', (r) => refRelatorio(r), null, 0.9),
    col('Empresa / Formação interna', (r) => parte(r, 'formador', 'formacao', 'Empresa ou formação interna'), null, 1.3),
    col('Nome do formador', (r) => parte(r, 'formador', 'formacao', 'Nome do formador')),
    col('Função do formador', (r) => parte(r, 'formador', 'formacao', 'Função do formador')),
    col('Local', (r) => v(r, 'local'), null, 1.1),
    col('Tipo de ação', (r) => v(r, 'tipoAcao'), null, 1.3),
    col('Nº de formandos', (r) => (ev(r, 'participantes', 'formandos') === '' ? '' : Number(ev(r, 'participantes', 'formandos'))), 'numero', 0.7),
    CUSTO,
    OBS,
    RUBRICA,
  ],
  RS10: [
    DATA,
    col('Ref. Relatório', (r) => refRelatorio(r, ev(r, 'medidas', 'relatorios')), null, 1.1),
    col('Exercício', (r) => v(r, 'exercicio'), null, 1.5),
    col('Local', (r) => v(r, 'local'), null, 1.1),
    col('Entidades participantes', (r) => ev(r, 'participantes', 'entidades'), null, 1.5),
    col('Nº de participantes', (r) => (ev(r, 'participantes', 'participantes') === '' ? '' : Number(ev(r, 'participantes', 'participantes'))), 'numero', 0.7),
    CUSTO,
    OBS,
    RUBRICA,
  ],
}

export function colunasDe(rs) {
  return [...BASE, ...COLUNAS[rs]]
}

/** Valor já pronto para ler (datas em dd/mm/aaaa, moeda formatada). */
export function textoCelula(coluna, valor) {
  if (valor === '' || valor == null) return ''
  if (coluna.tipo === 'data') return dataBR(String(valor))
  if (coluna.tipo === 'moeda') return Number(valor) ? `${MOEDA} ${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'Sem custo'
  return String(valor)
}

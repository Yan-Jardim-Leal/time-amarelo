import { useSyncExternalStore } from 'react'
import { RS, hoje } from '../data/registros'
import { acharItem, ondeFica, registrarOperacao, somarMeses, todosElementos } from './elementos-store'
import { anotarAto, criarRegistro, decidirAtos, etapasDe, registroPorCodigo } from './registros-store'
import { agendarPrazo } from './prazos'
import { mapAtual } from './map-store'

/*
 * Atos em cadeia: o que um registro obriga a fazer a seguir, segundo o regime jurídico de SCIE
 * (Decreto-Lei n.º 220/2008, na versão consolidada).
 *
 * Cada regra tem um gatilho (o registro criado, ou uma etapa concluída) e devolve propostas:
 *   - um registro novo, já preenchido e ligado ao de origem (ex.: anomalia corrigida → RS 5);
 *   - um prazo legal (ex.: próximo simulacro, próxima inspeção regular).
 * A pessoa confirma ou dispensa cada proposta. Os registros gerados têm as próprias regras,
 * então a cadeia continua (RS 1 → RS 3 → RS 5; RS 5 não conforme → RS 3 → RS 5; RS 10 → RS 9).
 */

const DL = 'DL 220/2008'

const somarDias = (n, base = hoje()) => {
  const d = new Date(`${base}T00:00:00`)
  d.setDate(d.getDate() + n)
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const dataBR = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')

// Alínea do art. 25.º, n.º 1 (contraordenação grave) pela manutenção deficiente de cada tipo
const ALINEA = {
  Extintor: 'q) extintores',
  Hidrante: 'r) rede de incêndio armada',
  'Boca-de-incêndio': 'u) hidrantes',
  Hidráulica: 's) e t) rede de incêndio e central de bombagem',
  'Detector de fumaça': 'o) deteção, alarme e alerta',
  'Detecção e alarme': 'o) deteção, alarme e alerta',
  'Acionador manual': 'o) deteção, alarme e alerta',
  Alarme: 'o) deteção, alarme e alerta',
  Compartimentação: 'rr) portas e divisórias resistentes ao fogo',
  'Iluminação de emergência': 'kk) fontes de energia de emergência',
  Elétrica: 'jj) instalações técnicas',
  Gás: 'jj) instalações técnicas',
  Água: 'jj) instalações técnicas',
}
const baseManutencao = (tipo) => (ALINEA[tipo] ? `${DL}, art. 25.º, n.º 1, al. ${ALINEA[tipo]}` : `${DL}, art. 25.º, n.º 1 (manutenção deficiente)`)

// Equipamento → RS 3 (e RS 5); instalação → RS 2 (e RS 4)
const ehInstalacao = (id) => acharItem(id)?.categoria === 'instalacao'
const rsAnomalia = (id) => (ehInstalacao(id) ? 'RS2' : 'RS3')
const rsManutencao = (ids) => (ids.length && ids.every(ehInstalacao) ? 'RS4' : 'RS5')

const respostasNao = (v) => Object.entries(v || {}).filter(([, x]) => x?.r === 'nao')

/* ---------- Regras ---------- */

export const REGRAS = [
  {
    // Feitas no próprio quiz (perguntas "Usaram equipamentos?" e "Chamaram os bombeiros?"): ficam aqui para a lista de regras
    id: 'ocorrencia-equipamentos',
    de: ['RS7'],
    gatilho: 'quiz',
    para: ['RS5'],
    nome: 'Equipamentos usados na ocorrência voltam à manutenção',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor: () => [],
  },
  {
    id: 'ocorrencia-bombeiros-quiz',
    de: ['RS7'],
    gatilho: 'quiz',
    para: ['RS8'],
    nome: 'Bombeiros chamados na ocorrência: registrar a intervenção',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor: () => [],
  },
  {
    id: 'inspecao-nao-conformidades',
    para: ['RS2', 'RS3'],
    de: ['RS1'],
    gatilho: 'etapa:entidade',
    nome: 'Não conformidade da inspeção vira anomalia com prazo',
    base: `${DL}, art. 19.º, n.º 7`,
    propor(reg, dados) {
      const ref = dados.valores?.refRelatorio || reg.codigo
      return (dados.valores?.naoConformidades || [])
        .filter((nc) => nc.descricao?.trim())
        .map((nc, i) => {
          const itens = nc.item && acharItem(nc.item) ? [acharItem(nc.item).id] : []
          const rs = itens.length ? rsAnomalia(itens[0]) : 'RS2'
          return {
            id: `nc-${i}`,
            tipo: 'registro',
            rs,
            itens,
            titulo: nc.descricao.trim(),
            descricao: `Regularizar até ${dataBR(nc.prazo || somarDias(30))}, como fixado no relatório ${ref}.`,
            relato: { valores: { impacto: nc.impacto || 'Médio', prazo: nc.prazo || somarDias(30) }, obs: `Não conformidade apontada no relatório ${ref}: ${nc.descricao.trim()}`, anexos: [] },
            marcado: true,
          }
        })
    },
  },
  {
    id: 'inspecao-regular-seguinte',
    para: ['prazo'],
    de: ['RS1'],
    gatilho: 'etapa:entidade',
    nome: 'Inspeção regular agenda a seguinte',
    base: `${DL}, art. 19.º, n.os 4 e 5`,
    propor(reg) {
      if (reg.relato.valores?.tipoRelatorio !== 'Inspeção') return []
      const map = mapAtual()
      const cat = Number(String(map?.categoria || '').charAt(0)) || 0
      const uts = map?.utilizacoes || []
      // 1.ª categoria só tem inspeção regular nas UT IV e V (escolares e hospitalares)
      if (cat === 1 && uts.length && !uts.some((u) => u === 'IV' || u === 'V')) return []
      const anos = { 1: 6, 2: 5, 3: 4, 4: 3 }[cat] || 6
      const data = somarMeses((reg.relato.valores?.data || hoje()).slice(0, 10), anos * 12)
      return [
        {
          id: 'proxima-inspecao',
          tipo: 'prazo',
          titulo: `Próxima inspeção regular até ${dataBR(data)}`,
          descricao: cat
            ? `${cat}.ª categoria de risco: no máximo ${anos} anos entre inspeções regulares, a pedido da entidade responsável.`
            : 'Sem a categoria de risco no MAP, usei o prazo mais longo (6 anos). Importe o MAP para o prazo certo.',
          prazo: { chave: 'inspecao-regular', titulo: 'Inspeção regular', data },
          marcado: !!cat,
        },
      ]
    },
  },
  {
    id: 'manutencao-nao-conforme',
    para: ['RS2', 'RS3'],
    de: ['RS4', 'RS5'],
    gatilho: 'etapa:intervencao',
    nome: 'Resultado não conforme abre anomalia',
    base: `${DL}, art. 25.º, n.º 1`,
    propor(reg, dados) {
      const op = reg.relato.valores?.operacao || 'manutenção'
      return Object.entries(dados.valores?.resultados || {})
        .filter(([, r]) => r !== 'Conforme')
        .map(([id, r]) => {
          const it = acharItem(id)
          return {
            id: `nc-${id}`,
            tipo: 'registro',
            rs: rsAnomalia(id),
            itens: [id],
            titulo: `${id}: ${r.toLowerCase()} na ${op.toLowerCase()}`,
            descricao: `${r === 'Não conforme' ? 'Equipamento fora de condições' : 'Ficou com reservas'}: abre a anomalia com prazo de 15 dias para corrigir.`,
            base: baseManutencao(it?.tipo),
            relato: { valores: { impacto: r === 'Não conforme' ? 'Alto' : 'Baixo', prazo: somarDias(r === 'Não conforme' ? 15 : 30) }, obs: `Resultado ${r.toLowerCase()} na ${op.toLowerCase()} registrada em ${reg.codigo}.`, anexos: [] },
            marcado: r === 'Não conforme',
          }
        })
    },
  },
  {
    id: 'anomalia-corrigida',
    para: ['RS4', 'RS5'],
    de: ['RS2', 'RS3'],
    gatilho: 'etapa:intervencao',
    nome: 'Anomalia corrigida entra na relação de manutenções',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor(reg, dados) {
      const rs = rsManutencao(reg.itens)
      const operacao = `Correção da anomalia ${reg.codigo}`
      // As fotos do que foi feito seguem como anexos da manutenção (o relatório continua um só)
      const fotos = (dados.valores?.fotos || []).map((f, i) => `${f}#correcao-${reg.codigo}-${i + 1}.jpg`)
      return [
        {
          id: 'manutencao-corretiva',
          tipo: 'registro',
          rs,
          itens: reg.itens,
          titulo: `Manutenção corretiva ${reg.itens.length ? `em ${reg.itens.join(', ')}` : ''}`.trim(),
          descricao: 'A intervenção já feita é copiada; falta só registrar o custo e rubricar.',
          relato: { valores: { operacao }, obs: reg.relato.obs || '', anexos: [] },
          etapas: {
            intervencao: {
              valores: {
                intervencao: dados.valores?.intervencao,
                dataOperacao: hoje(),
                resultados: Object.fromEntries(reg.itens.map((id) => [id, 'Conforme'])),
                refRelatorio: '',
              },
              obs: dados.obs || '',
              anexos: [...(dados.anexos || []), ...fotos],
              por: dados.por,
              em: new Date().toISOString(),
            },
          },
          depois: (novo) => registrarOperacao(reg.itens, operacao, hoje(), { registro: novo.codigo, resultados: Object.fromEntries(reg.itens.map((id) => [id, 'Conforme'])) }),
          marcado: true,
        },
      ]
    },
  },
  {
    id: 'ocorrencia-bombeiros',
    para: ['RS8'],
    de: ['RS7'],
    gatilho: 'etapa:medidas',
    nome: 'Ocorrência com bombeiros pede a cópia do relatório de intervenção',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor(reg, dados) {
      // Respondido no quiz ("Chamaram os bombeiros?"): o RS 8 já nasceu junto, ou não se aplica
      if (reg.relato.valores?.bombeiros || reg.derivados?.some((d) => d.codigo.startsWith('RS8'))) return []
      const texto = [reg.relato.obs, dados.valores?.preventivas, dados.valores?.corretivas].join(' ')
      const citou = /bombeir|\b112\b|\bINEM\b|\bPSP\b|\bGNR\b|prote[çc][ãa]o civil/i.test(texto)
      const it = reg.itens[0] && acharItem(reg.itens[0])
      return [
        {
          id: 'rs8',
          tipo: 'registro',
          rs: 'RS8',
          itens: [],
          titulo: 'Registrar a intervenção dos bombeiros ou de emergência',
          descricao: citou ? 'A ocorrência cita bombeiros ou serviços de emergência: guarde a cópia do relatório deles.' : 'Se houve intervenção externa, guarde a cópia do relatório.',
          relato: {
            valores: { tipoIntervencao: 'Intervenção', inicio: `${(reg.relato.valores?.data || hoje()).slice(0, 10)}T00:00`, local: it ? ondeFica(it) : `Local da ocorrência ${reg.codigo}` },
            obs: `Intervenção ligada à ocorrência ${reg.codigo}. ${reg.relato.obs || ''}`.trim(),
            anexos: [],
          },
          marcado: citou,
        },
      ]
    },
  },
  {
    id: 'emergencia-ocorrencia',
    para: ['RS7'],
    de: ['RS8'],
    gatilho: 'relato',
    nome: 'Emergência fica também como ocorrência',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor(reg) {
      if (reg.origem) return [] // já veio de uma ocorrência
      return [
        {
          id: 'rs7',
          tipo: 'registro',
          rs: 'RS7',
          itens: [],
          titulo: 'Registrar a ocorrência',
          descricao: 'Toda ocorrência ligada à segurança contra incêndio entra no registo de segurança, com as medidas tomadas.',
          relato: { valores: { data: (reg.relato.valores?.inicio || hoje()).slice(0, 10) }, obs: `Ocorrência com ${reg.relato.valores?.tipoIntervencao === 'Emergência' ? 'emergência' : 'intervenção externa'} (${reg.codigo}). ${reg.relato.obs || ''}`.trim(), anexos: [] },
          marcado: reg.relato.valores?.tipoIntervencao === 'Emergência',
        },
      ]
    },
  },
  {
    id: 'emergencia-equipamentos',
    para: ['RS5'],
    de: ['RS8'],
    gatilho: 'etapa:conclusao',
    nome: 'Equipamentos usados na emergência voltam à manutenção',
    base: `${DL}, art. 21.º, n.º 1, al. c)`,
    propor(reg) {
      return [
        {
          id: 'rs5-usados',
          tipo: 'registro',
          rs: 'RS5',
          itens: [],
          escolher: { categoria: 'equipamento', rotulo: 'Quais equipamentos foram usados?' },
          titulo: 'Repor os equipamentos usados',
          descricao: 'Extintores descarregados ou carretéis usados precisam de manutenção antes de voltar ao serviço.',
          relato: { valores: { operacao: 'Reposição após intervenção' }, obs: `Equipamentos usados na intervenção ${reg.codigo}.`, anexos: [] },
          marcado: false,
        },
      ]
    },
  },
  {
    id: 'simulacro-equipamentos',
    para: ['RS2', 'RS3'],
    de: ['RS10'],
    gatilho: 'etapa:avaliacao',
    nome: 'Equipamento que falhou no simulacro vira anomalia',
    base: `${DL}, art. 25.º, n.º 1, als. o) e q)`,
    propor(reg, dados) {
      const falhas = respostasNao(dados.valores?.instalacoesTecnicas)
      const props = []
      const alarme = falhas.find(([q]) => /alarme|dete[çc]/i.test(q))
      const extintores = falhas.find(([q]) => /extintor/i.test(q))
      const tiposAlarme = ['Detecção e alarme', 'Alarme', 'Detector de fumaça', 'Acionador manual']
      if (alarme) {
        const inst = todosElementos().filter((e) => tiposAlarme.includes(e.tipo) && e.categoria === 'instalacao')
        props.push({
          id: 'alarme',
          tipo: 'registro',
          rs: inst.length ? 'RS2' : 'RS3',
          itens: inst.map((e) => e.id),
          escolher: inst.length ? null : { tipos: tiposAlarme, rotulo: 'Quais detectores ou botões falharam?' },
          titulo: 'Alarme ou deteção não funcionou no simulacro',
          descricao: alarme[1].obs || 'Falha apontada na avaliação do simulacro.',
          relato: { valores: { impacto: 'Alto', prazo: somarDias(7) }, obs: `Simulacro ${reg.codigo}: ${alarme[0]} Não. ${alarme[1].obs || ''}`.trim(), anexos: [] },
          marcado: true,
        })
      }
      if (extintores) {
        props.push({
          id: 'extintores',
          tipo: 'registro',
          rs: 'RS3',
          itens: [],
          escolher: { tipos: ['Extintor'], rotulo: 'Quais extintores falharam?' },
          titulo: 'Extintores não funcionaram no simulacro',
          descricao: extintores[1].obs || 'Falha apontada na avaliação do simulacro.',
          relato: { valores: { impacto: 'Alto', prazo: somarDias(7) }, obs: `Simulacro ${reg.codigo}: ${extintores[0]} Não. ${extintores[1].obs || ''}`.trim(), anexos: [] },
          marcado: true,
        })
      }
      return props
    },
  },
  {
    id: 'simulacro-formacao',
    para: ['RS9'],
    de: ['RS10'],
    gatilho: 'etapa:avaliacao',
    nome: 'Falha de comportamento no simulacro pede formação',
    base: `${DL}, art. 21.º, n.º 1, al. d) e art. 25.º, n.º 1, al. ee)`,
    propor(reg, dados) {
      const falhas = ['instrucoesGerais', 'ocupantes', 'instrucoesParticulares'].flatMap((k) => respostasNao(dados.valores?.[k]).map(([q]) => q))
      if (!falhas.length) return []
      return [
        {
          id: 'rs9',
          tipo: 'registro',
          rs: 'RS9',
          itens: [],
          titulo: 'Ação de formação sobre o que falhou',
          descricao: `${falhas.length} ${falhas.length === 1 ? 'resposta negativa' : 'respostas negativas'} na avaliação: ${falhas.slice(0, 3).join(' ')}${falhas.length > 3 ? '...' : ''}`,
          relato: {
            valores: { tipoAcao: 'Reciclagem de evacuação e procedimentos de emergência', data: somarDias(30), local: reg.relato.valores?.local || '' },
            obs: `Falhas no simulacro ${reg.codigo}: ${falhas.join(' ')}`,
            anexos: [],
          },
          marcado: true,
        },
      ]
    },
  },
  {
    id: 'simulacro-seguinte',
    para: ['prazo'],
    de: ['RS10'],
    gatilho: 'etapa:medidas',
    nome: 'Simulacro agenda o seguinte',
    base: `${DL}, art. 22.º, n.º 5 e art. 25.º, n.º 1, al. ff)`,
    propor(reg) {
      const meses = Number(mapAtual()?.simulacrosMeses) || 12
      const feito = reg.etapas?.relatorio?.valores?.dataEvacuacao || reg.relato.valores?.data || hoje()
      const data = somarMeses(feito.slice(0, 10), meses)
      return [
        {
          id: 'proximo-simulacro',
          tipo: 'prazo',
          titulo: `Próximo simulacro até ${dataBR(data)}`,
          descricao: mapAtual()?.simulacrosMeses ? `Periodicidade do MAP: a cada ${meses} meses.` : 'Sem periodicidade no MAP, usei 12 meses. Confira no regulamento técnico para a sua UT e categoria.',
          prazo: { chave: 'simulacro', titulo: 'Simulacro', data },
          marcado: true,
        },
      ]
    },
  },
  {
    id: 'modificacao-autoprotecao',
    para: ['prazo'],
    de: ['RS6'],
    gatilho: 'etapa:conclusao',
    nome: 'Modificação ou alteração pede revisão das medidas de autoproteção',
    base: `${DL}, art. 22.º, n.os 2 e 3`,
    propor(reg) {
      const tipo = reg.relato.valores?.tipoTrabalho
      if (!['Modificação', 'Alteração'].includes(tipo)) return []
      const data = somarDias(30)
      return [
        {
          id: 'rever-map',
          tipo: 'prazo',
          titulo: 'Rever as medidas de autoproteção',
          descricao: `${tipo} concluída: o responsável de segurança aprova e regista a revisão. Se mudou a categoria de risco ou a utilização-tipo, a revisão vai à ANEPC (ou ao município, na 1.ª categoria) para parecer.`,
          prazo: { chave: `rever-map-${reg.codigo}`, titulo: 'Revisão das medidas de autoproteção', data },
          marcado: true,
        },
      ]
    },
  },
]

/** Propostas de uma regra para um registro num gatilho, já com a regra e a base legal. */
export function propostasPara(reg, gatilho, dados = {}) {
  return REGRAS.filter((r) => r.de.includes(reg.rs) && r.gatilho === gatilho)
    .flatMap((r) => r.propor(reg, dados).map((p) => ({ ...p, chave: `${gatilho}|${r.id}:${p.id}`, regra: r.id, nomeRegra: r.nome, base: p.base || r.base })))
    .filter((p) => !reg.atosDecididos?.includes(p.chave))
}

/** Gatilhos já alcançados pelo registro: o relato e cada etapa concluída. */
export function gatilhosAlcancados(reg) {
  return ['relato', ...etapasDe(reg).filter((e) => reg.etapas?.[e.id]).map((e) => `etapa:${e.id}`)]
}

/** Propostas ainda por decidir em todos os gatilhos já alcançados (ex.: a pessoa fechou a folha). */
export function atosPorDecidir(reg) {
  return gatilhosAlcancados(reg).flatMap((g) => {
    const id = g.startsWith('etapa:') ? g.slice(6) : null
    return propostasPara(reg, g, id ? reg.etapas[id] : {})
  })
}

/** Põe de novo na fila tudo o que ficou por decidir num registro. */
export function reabrirAtos(codigo) {
  const reg = registroPorCodigo(codigo)
  if (!reg) return 0
  const propostas = atosPorDecidir(reg)
  if (propostas.length) {
    fila = [...fila.filter((f) => f.codigo !== codigo), { codigo, gatilho: 'todos', propostas }]
    avisar()
  }
  return propostas.length
}

/* ---------- Fila de propostas (mostrada pela folha AtosEmCadeia) ---------- */

let fila = []
const ouvintes = new Set()
const avisar = () => ouvintes.forEach((f) => f())

export function useAtosPropostos() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => fila,
  )
}

/** Calcula as propostas do gatilho e, havendo alguma, põe na fila para a pessoa confirmar. */
export function proporAtos(codigo, gatilho, dados = {}) {
  const reg = registroPorCodigo(codigo)
  if (!reg) return 0
  // A etapa gravada traz quem concluiu e quando; os dados do formulário completam
  const etapaId = gatilho.startsWith('etapa:') ? gatilho.slice(6) : null
  const propostas = propostasPara(reg, gatilho, etapaId ? { ...reg.etapas?.[etapaId], ...dados } : dados)
  if (propostas.length) {
    fila = [...fila, { codigo, gatilho, propostas }]
    avisar()
  }
  return propostas.length
}

/**
 * Executa as propostas escolhidas (cada uma com os itens finais) e dispensa as outras,
 * anotando tudo no registro de origem. Devolve os códigos dos registros criados.
 */
export function executarAtos(codigo, escolhidas, dispensadas = []) {
  const criados = []
  for (const p of escolhidas) {
    if (p.tipo === 'prazo') {
      agendarPrazo({ ...p.prazo, base: p.base, origem: codigo })
      anotarAto(codigo, `Prazo agendado: ${p.titulo}. ${p.base}.`)
      continue
    }
    const novo = criarRegistro({
      rs: p.rs,
      itens: p.itens,
      relato: p.relato,
      etapas: p.etapas || {},
      origem: { codigo, regra: p.regra, base: p.base, motivo: p.titulo },
    })
    p.depois?.(novo)
    criados.push(novo.codigo)
  }
  for (const p of dispensadas) anotarAto(codigo, `Ato dispensado: ${p.titulo}. ${p.base}.`)
  decidirAtos(codigo, [...escolhidas, ...dispensadas].map((p) => p.chave))
  fila = fila.filter((f) => f.codigo !== codigo)
  avisar()
  return criados
}

/** Tira o primeiro grupo da fila sem fazer nada (fechar a folha). */
export function adiarAtos(codigo) {
  fila = fila.filter((f) => f.codigo !== codigo)
  avisar()
}

export const nomeRS = (rs) => RS[rs]?.titulo || rs

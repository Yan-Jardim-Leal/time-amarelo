import PISOS from './apresentacao-deteccao.json'

/*
 * Apresentação: projeto de SCI usado na demonstração do primeiro acesso.
 *
 * As plantas (public/apresentacao) e as posições dos equipamentos saíram do PDF
 * P1045-SCI-3.0_PD com scripts/extrair-apresentacao.py:
 *  - detectores: símbolo de detector óptico (quadrado vermelho) achado na imagem das pranchas;
 *  - extintores: rótulos "8A" e "CO2" no texto do PDF;
 *  - local: nome do ambiente escrito mais perto de cada equipamento.
 * Na apresentação o app "analisa" o PDF enviado e carrega estes dados.
 */

export const PROJETO = {
  arquivo: 'P1045-SCI-3.0_PD.pdf',
  titulo: 'Fit-Out CB, Fase 1',
  cliente: 'Caetano Baviera, Comércio de Automóveis',
  endereco: 'R. Barreiro, 547, 4405-730 Vila Nova de Gaia',
  pranchas: 14,
  pranchasPlantas: [6, 7, 8],
  pisos: PISOS,
}

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Número estável a partir do código, para as datas não mudarem a cada carga
function hash(texto) {
  let h = 2166136261
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return h
}

/**
 * Datas de manutenção plausíveis: a maioria em dia, algumas vencendo nos próximos
 * dias e poucas vencidas, para os alertas e pendências aparecerem na apresentação.
 */
function datas(id, periodicidade) {
  const h = hash(id)
  const hoje = new Date()
  const ultima = new Date(hoje)
  const faixa = h % 50
  if (faixa === 0) ultima.setDate(ultima.getDate() - periodicidade * 30 - 4 - (h % 9)) // vencida (~2%)
  else if (faixa <= 2) ultima.setDate(ultima.getDate() - periodicidade * 30 + 6 + (h % 20)) // vence em breve (~4%)
  else ultima.setDate(ultima.getDate() - (h % 230) - 5) // feita nos últimos meses: em dia
  const proxima = new Date(ultima)
  proxima.setMonth(proxima.getMonth() + periodicidade)
  return { ultimaInspecao: iso(ultima), proximaManutencao: iso(proxima) }
}

/** Equipamentos detectados, prontos para o cadastro. */
export function equipamentosDetectados() {
  const agora = new Date().toISOString()
  const lista = []
  PISOS.forEach((p, i) => {
    const n = i + 1
    const historico = (texto) => [{ tipo: 'cadastro', em: agora, por: 'Vigora', texto }]
    const prancha = n === 1 ? 6 : n <= 3 ? 7 : 8
    p.extintores.forEach(([x, y, rotulo, local], k) => {
      const id = `EX-${n}${pad(k + 1)}`
      lista.push({
        id,
        categoria: 'equipamento',
        tipo: 'Extintor',
        detalhe: rotulo === 'CO2' ? 'CO₂, 5 kg' : 'Portátil, eficácia 8A',
        andar: p.andar,
        local,
        posicao: '',
        periodicidade: 12,
        ...datas(id, 12),
        responsaveis: [],
        alertas: null,
        planta: { x, y },
        historico: historico(`Detectado na prancha ${pad(prancha)} do projeto ${PROJETO.arquivo}.`),
      })
    })
    p.detectores.forEach(([x, y, local], k) => {
      const id = `DF-${n}${pad(k + 1)}`
      lista.push({
        id,
        categoria: 'equipamento',
        tipo: 'Detector de fumaça',
        detalhe: 'Detector óptico de fumos',
        andar: p.andar,
        local,
        posicao: '',
        periodicidade: 12,
        ...datas(id, 12),
        responsaveis: [],
        alertas: null,
        planta: { x, y },
        historico: historico(`Detectado na prancha ${pad(prancha)} do projeto ${PROJETO.arquivo}.`),
      })
    })
  })
  return lista
}

export function contagem() {
  const ext = PISOS.reduce((s, p) => s + p.extintores.length, 0)
  const det = PISOS.reduce((s, p) => s + p.detectores.length, 0)
  return { pisos: PISOS.length, extintores: ext, detectores: det, total: ext + det }
}

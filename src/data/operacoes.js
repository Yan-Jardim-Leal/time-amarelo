/*
 * Operações de manutenção sugeridas por tipo de equipamento ou instalação.
 *
 * Cada elemento recebe uma cópia destas operações ao ser cadastrado e pode mudá-las depois
 * (nome, periodicidade e referência técnica). As referências são as normas usadas em Portugal
 * para cada equipamento; o texto é livre para a pessoa ajustar ao contrato ou ao fabricante.
 */

const RT_SCIE = 'RT-SCIE (Portaria n.º 1532/2008)'

export const CATALOGO = {
  Extintor: [
    { nome: 'Verificação pelo utilizador', periodicidade: 3, referencia: 'NP 4413' },
    { nome: 'Manutenção anual', periodicidade: 12, referencia: 'NP 4413' },
    { nome: 'Recarga e ensaio de pressão', periodicidade: 60, referencia: 'NP 4413' },
  ],
  Hidrante: [
    { nome: 'Inspeção pelo utilizador', periodicidade: 3, referencia: 'NP EN 671-3' },
    { nome: 'Manutenção anual', periodicidade: 12, referencia: 'NP EN 671-3' },
    { nome: 'Ensaio de pressão da mangueira', periodicidade: 60, referencia: 'NP EN 671-3' },
  ],
  'Iluminação de emergência': [
    { nome: 'Teste de funcionamento', periodicidade: 1, referencia: 'EN 50172' },
    { nome: 'Ensaio de autonomia', periodicidade: 12, referencia: 'EN 50172' },
  ],
  'Detector de fumaça': [
    { nome: 'Teste de detecção', periodicidade: 6, referencia: `NP EN 54, ${RT_SCIE}` },
    { nome: 'Limpeza e calibração', periodicidade: 12, referencia: 'NP EN 54' },
  ],
  'Acionador manual': [{ nome: 'Teste de acionamento', periodicidade: 12, referencia: `NP EN 54-11, ${RT_SCIE}` }],
  'Detecção e alarme': [
    { nome: 'Teste da central e baterias', periodicidade: 6, referencia: `NP EN 54-2, ${RT_SCIE}` },
    { nome: 'Manutenção anual do SADI', periodicidade: 12, referencia: RT_SCIE },
  ],
  Hidráulica: [
    { nome: 'Arranque da bomba de incêndio', periodicidade: 1, referencia: 'NP EN 12845' },
    { nome: 'Manutenção semestral', periodicidade: 6, referencia: 'NP EN 12845' },
  ],
  Compartimentação: [{ nome: 'Verificação de fecho e vedação', periodicidade: 6, referencia: RT_SCIE }],
  Elétrica: [{ nome: 'Inspeção do quadro', periodicidade: 12, referencia: 'RTIEBT' }],
  Sinalização: [{ nome: 'Verificação da sinalética', periodicidade: 12, referencia: 'ISO 7010, NP 4386' }],
  'Boca-de-incêndio': [
    { nome: 'Inspeção e manobra', periodicidade: 6, referencia: 'NP EN 14384' },
    { nome: 'Ensaio de pressão e caudal', periodicidade: 12, referencia: 'NP EN 14384' },
  ],
  Alarme: [{ nome: 'Teste do sinal de alarme', periodicidade: 3, referencia: RT_SCIE }],
  Gás: [{ nome: 'Verificação das válvulas de corte', periodicidade: 12, referencia: RT_SCIE }],
  Água: [{ nome: 'Verificação da entrada geral e válvulas', periodicidade: 12, referencia: RT_SCIE }],
}

const GENERICA = { nome: 'Manutenção periódica', referencia: '' }

/** Nomes e referências já conhecidos, para sugerir ao digitar. */
export const NOMES = [...new Set(Object.values(CATALOGO).flatMap((l) => l.map((o) => o.nome)))].sort()
export const REFERENCIAS = [...new Set(Object.values(CATALOGO).flatMap((l) => l.map((o) => o.referencia)))].filter(Boolean).sort()

/** Operações sugeridas para um tipo; tipos fora do catálogo recebem uma genérica com a periodicidade dada. */
export function operacoesDoTipo(tipo, periodicidade = 12) {
  return CATALOGO[tipo]?.map((o) => ({ ...o })) || [{ ...GENERICA, periodicidade: Number(periodicidade) || 12 }]
}

export const PERIODOS = [1, 3, 6, 12, 24, 60]

export function periodo(m) {
  m = Number(m)
  if (m === 1) return 'todo mês'
  if (m % 12 === 0) return m === 12 ? 'todo ano' : `a cada ${m / 12} anos`
  return `a cada ${m} meses`
}

export function rotuloPeriodo(m) {
  return m === 1 ? '1 mês' : m % 12 === 0 ? `${m / 12} ${m === 12 ? 'ano' : 'anos'}` : `${m} meses`
}

/** Resultado de uma operação feita, por equipamento. */
export const RESULTADOS = [
  { valor: 'Conforme', classe: 'ok' },
  { valor: 'Com reservas', classe: 'warn' },
  { valor: 'Não conforme', classe: 'red' },
]

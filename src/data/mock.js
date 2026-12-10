// Dados de exemplo do caso de estudo (Centro Oftalmológico de Bragança) enquanto o backend não existe.
// Hoje, para efeitos do protótipo: 09/12/2026.

export const HOJE = '2026-12-09'

export const edificio = {
  nome: 'Centro Oftalmológico de Bragança',
  morada: 'Av. Sá Carneiro, 120, Bragança',
  utilizacao: 'UT V, Hospitalar',
  categoria: '2.ª categoria de risco',
  responsavel: 'Carla Menezes',
  delegado: 'Rui Pinheiro',
  empresaManutencao: { nome: 'Segurex Lda.', anepc: 'ANEPC 4821', validade: '2027-06-30' },
}

export const utilizador = { nome: 'Marina', cargo: 'Delegada de segurança' }

/*
 * Tipos de equipamento. "natureza" decide o RS (RN02/RN03): o QR já diz se o
 * equipamento é de segurança ou técnico, por isso o utilizador só escolhe
 * manutenção ou anomalia. As anomalias comuns (RF07) são para tocar, não escrever.
 */
export const tipos = {
  extintor: {
    nome: 'Extintor',
    natureza: 'seguranca',
    meses: 12,
    anomalias: [
      'Fora do lugar',
      'Selo vencido',
      'Manómetro no vermelho',
      'Danificado',
      { texto: 'Foi usado', incendio: true },
    ],
  },
  carretel: {
    nome: 'Carretel',
    natureza: 'seguranca',
    meses: 12,
    anomalias: ['Fuga de água', 'Mangueira danificada', 'Acesso obstruído', 'Válvula presa'],
  },
  sadi: {
    nome: 'Deteção de incêndio',
    natureza: 'seguranca',
    meses: 3,
    anomalias: ['Detetor em falha', 'Falso alarme', 'Bateria fraca', 'Central em avaria'],
  },
  porta: {
    nome: 'Porta corta-fogo',
    natureza: 'seguranca',
    meses: 12,
    anomalias: ['Não fecha', 'Mola avariada', 'Aberta sem íman', 'Acesso obstruído'],
  },
  tecnica: {
    nome: 'Instalação técnica',
    natureza: 'tecnica',
    meses: 12,
    anomalias: ['Avaria', 'Fuga', 'Ruído anormal', 'Fora de serviço'],
  },
}

// estado: 'ok' | 'avencer' | 'vencido' | 'anomalia' | 'fora'
export const equipamentosIniciais = [
  { id: 'EXT-07', tipo: 'extintor', detalhe: 'Pó ABC, 6 kg', local: 'Piso 0 · Corredor norte', proxima: '2027-03-12', estado: 'ok' },
  { id: 'EXT-12', tipo: 'extintor', detalhe: 'CO₂, 5 kg', local: 'Piso 1 · Bloco operatório', proxima: '2027-06-10', estado: 'ok' },
  { id: 'EXT-03', tipo: 'extintor', detalhe: 'Pó ABC, 6 kg', local: 'Piso -1 · Cozinha', proxima: '2026-11-30', estado: 'vencido' },
  { id: 'CAR-02', tipo: 'carretel', detalhe: 'Mangueira de 25 m', local: 'Piso 0 · Receção', proxima: '2027-01-15', estado: 'avencer' },
  { id: 'POR-05', tipo: 'porta', detalhe: 'EI 60, duas folhas', local: 'Piso 1 · Escada B', proxima: '2027-09-01', estado: 'anomalia' },
  { id: 'SAD-01', tipo: 'sadi', detalhe: 'Central e 42 detetores', local: 'Piso 0 · Sala técnica', proxima: '2027-02-20', estado: 'ok' },
  { id: 'CLI-01', tipo: 'tecnica', detalhe: 'Unidade de climatização', local: 'Piso -1 · Casa das máquinas', proxima: '2027-04-05', estado: 'ok' },
]

// critica: sobe a cor para vermelho independentemente da idade
export const pendenciasIniciais = [
  {
    id: 'RS3-2026-011',
    rs: 'RS3',
    equipId: 'EXT-03',
    titulo: 'Manutenção vencida',
    aberta: '2026-11-30',
    critica: true,
    estado: 'aberta',
    autor: 'Alerta automático',
  },
  {
    id: 'RS3-2026-012',
    rs: 'RS3',
    equipId: 'POR-05',
    titulo: 'Não fecha',
    aberta: '2026-12-04',
    critica: false,
    estado: 'aberta',
    autor: 'Rui Pinheiro',
  },
  {
    id: 'RS3-2026-013',
    rs: 'RS3',
    equipId: 'CAR-02',
    titulo: 'Fuga de água',
    aberta: '2026-12-08',
    critica: false,
    estado: 'a-confirmar', // reporte sem conta: o responsável valida (RN06)
    autor: 'Visitante',
  },
]

// Último número emitido por RS no ano (RF18)
export const sequenciaInicial = { RS2: 5, RS3: 13, RS4: 8, RS5: 41, RS7: 2 }

export const comoResolvido = [
  'Reparado pela empresa',
  'Substituído',
  'Recarregado',
  'Corrigido internamente',
]

// ---------- Funções puras ----------

export function acharEquipamento(lista, codigo) {
  const id = String(codigo || '')
    .replace(/^.*\/e\//i, '') // URL curta do QR: https://sa.pt/e/EXT-07
    .replace(/^SA:/i, '')
    .trim()
    .toUpperCase()
  return lista.find((e) => e.id === id)
}

export function dias(deIso, paraIso = HOJE) {
  return Math.round((new Date(paraIso) - new Date(deIso)) / 86400000)
}

export function formatarData(iso) {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export function somarMeses(iso, meses) {
  const d = new Date(`${iso}T12:00:00`)
  d.setMonth(d.getMonth() + meses)
  return d.toISOString().slice(0, 10)
}

// Cor pela idade e criticidade (RF26)
export function urgencia(p) {
  if (p.critica) return 'alta'
  const idade = dias(p.aberta)
  return idade > 7 ? 'alta' : idade > 2 ? 'media' : 'baixa'
}

export function idadeTexto(iso) {
  const d = dias(iso)
  return d <= 0 ? 'hoje' : d === 1 ? 'há 1 dia' : `há ${d} dias`
}

// Alertas recorrentes a 60, 30, 15 e 7 dias, no vencimento e depois (RN11)
export function alertaManutencao(proxima) {
  const d = dias(HOJE, proxima)
  if (d < 0) return { dias: d, texto: `Venceu há ${-d} dias`, urgente: true }
  if (d === 0) return { dias: d, texto: 'Vence hoje', urgente: true }
  if (d <= 60) return { dias: d, texto: `Vence em ${d} dias`, urgente: d <= 15 }
  return null
}

// Dados de exemplo enquanto o backend não existe.

export const empresa = {
  nome: 'Metalúrgica Ribeira',
  razao: 'Metalúrgica Ribeira Ltda.',
  cnpj: '12.345.678/0001-90',
  endereco: 'Av. das Indústrias, 1450, Distrito Industrial, Joinville (SC)',
  responsavel: 'Carla Menezes',
  avcb: { numero: 'AVCB 0457/2025', validade: '2027-03-18' },
  brigada: [
    { nome: 'Carla Menezes', papel: 'Coordenadora da brigada' },
    { nome: 'Rafael Souza', papel: 'Brigadista, turno A' },
    { nome: 'Juliana Prado', papel: 'Brigadista, turno B' },
    { nome: 'Diego Ramos', papel: 'Brigadista, turno C' },
  ],
}

export const usuario = {
  nome: 'Marina',
  cargo: 'Técnica de segurança',
}

// status: 'ok' | 'pendente' | 'vencido'
export const equipamentos = [
  {
    id: 'EX-014',
    tipo: 'Extintor',
    detalhe: 'Pó químico ABC, 6 kg',
    local: 'Galpão 2, coluna C4',
    ultimaInspecao: '2026-11-10',
    proximaManutencao: '2026-12-14',
    status: 'pendente',
  },
  {
    id: 'EX-021',
    tipo: 'Extintor',
    detalhe: 'CO₂, 6 kg',
    local: 'Sala de painéis elétricos',
    ultimaInspecao: '2026-11-28',
    proximaManutencao: '2027-05-02',
    status: 'ok',
  },
  {
    id: 'EX-033',
    tipo: 'Extintor',
    detalhe: 'Água pressurizada, 10 L',
    local: 'Almoxarifado',
    ultimaInspecao: '2026-09-02',
    proximaManutencao: '2026-11-30',
    status: 'vencido',
  },
  {
    id: 'HD-03',
    tipo: 'Hidrante',
    detalhe: 'Abrigo com 2 mangueiras de 15 m',
    local: 'Pátio de carga, portão 1',
    ultimaInspecao: '2026-10-21',
    proximaManutencao: '2026-12-21',
    status: 'pendente',
  },
  {
    id: 'LE-22',
    tipo: 'Iluminação de emergência',
    detalhe: 'Bloco autônomo 2×LED',
    local: 'Escada B, 1º andar',
    ultimaInspecao: '2026-11-15',
    proximaManutencao: '2027-02-15',
    status: 'ok',
  },
]

export const pendencias = [
  {
    id: 'p1',
    nivel: 'critico',
    titulo: 'Recarga vencida do extintor EX-033',
    local: 'Almoxarifado',
    prazo: 'Venceu em 30/11',
    descricao:
      'O extintor está fora da validade da recarga. Retire do posto, coloque um reserva no lugar e envie para a empresa de manutenção.',
  },
  {
    id: 'p2',
    nivel: 'atencao',
    titulo: 'Recarga do extintor EX-014 vence em 5 dias',
    local: 'Galpão 2, coluna C4',
    prazo: 'Vence em 14/12',
    descricao: 'Agende a recarga com a empresa de manutenção antes do vencimento.',
  },
  {
    id: 'p3',
    nivel: 'atencao',
    titulo: 'Inspeção mensal do hidrante HD-03',
    local: 'Pátio de carga, portão 1',
    prazo: 'Até 21/12',
    descricao:
      'Confira mangueiras, esguicho, chave storz e se o abrigo está desobstruído e sinalizado.',
  },
]

export const avisos = [
  {
    id: 'a1',
    titulo: 'Simulado de evacuação na terça, 15/12',
    data: 'Publicado hoje',
    descricao:
      'O alarme vai tocar às 10h. Todos os setores seguem a rota de fuga até o ponto de encontro no estacionamento.',
  },
  {
    id: 'a2',
    titulo: 'Treinamento da brigada remarcado',
    data: 'Publicado em 05/12',
    descricao: 'O treinamento prático com extintores passa para sexta, 18/12, às 14h, no pátio.',
  },
  {
    id: 'a3',
    titulo: 'Novo hidrante no galpão 3',
    data: 'Publicado em 28/11',
    descricao: 'O hidrante HD-07 foi instalado e já está cadastrado. Inclua na ronda mensal.',
  },
]

export const tiposOcorrencia = [
  'Princípio de incêndio',
  'Equipamento danificado',
  'Equipamento ausente',
  'Rota de fuga obstruída',
  'Vazamento',
  'Outro',
]

export function acharEquipamento(codigo) {
  const id = String(codigo || '')
    .replace(/^SA:/i, '')
    .trim()
    .toUpperCase()
  return equipamentos.find((e) => e.id === id)
}

export function formatarData(iso) {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

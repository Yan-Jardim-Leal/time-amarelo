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

// Perfis que podem entrar no app e assinar registros
export const perfis = [{ nome: 'Marina Alves', papel: 'Técnica de segurança' }, ...empresa.brigada]

export function iniciais(nome) {
  return nome
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
}

export function primeiroNome(nome) {
  return nome.split(' ')[0]
}

// Cadastro de equipamentos e instalações. status: 'ok' | 'pendente' | 'vencido'
const eq = (id, tipo, detalhe, andar, local, posicao, ultimaInspecao, proximaManutencao, status) => ({
  id,
  tipo,
  detalhe,
  andar,
  local,
  posicao,
  ultimaInspecao,
  proximaManutencao,
  status,
})

export const equipamentos = [
  eq('EX-014', 'Extintor', 'Pó químico ABC, 6 kg', 'Térreo', 'Galpão 2', 'coluna C4', '2026-11-10', '2026-12-14', 'pendente'),
  eq('EX-015', 'Extintor', 'Pó químico ABC, 6 kg', 'Térreo', 'Galpão 2', 'portão de carga', '2026-11-10', '2027-03-20', 'ok'),
  eq('EX-021', 'Extintor', 'CO₂, 6 kg', 'Térreo', 'Sala de painéis', 'ao lado do QGBT', '2026-11-28', '2027-05-02', 'ok'),
  eq('EX-033', 'Extintor', 'Água pressurizada, 10 L', 'Térreo', 'Almoxarifado', 'entrada', '2026-09-02', '2026-11-30', 'vencido'),
  eq('EX-040', 'Extintor', 'Pó químico ABC, 4 kg', '1º andar', 'Escritórios', 'corredor central', '2026-11-18', '2027-04-10', 'ok'),
  eq('EX-041', 'Extintor', 'CO₂, 6 kg', '1º andar', 'Sala de servidores', 'porta', '2026-11-18', '2027-04-10', 'ok'),
  eq('EX-052', 'Extintor', 'Pó químico ABC, 6 kg', '2º andar', 'Refeitório', 'cozinha', '2026-10-30', '2027-01-08', 'pendente'),
  eq('HD-03', 'Hidrante', 'Abrigo com 2 mangueiras de 15 m', 'Térreo', 'Pátio de carga', 'portão 1', '2026-10-21', '2026-12-21', 'pendente'),
  eq('HD-04', 'Hidrante', 'Abrigo com 2 mangueiras de 15 m', '1º andar', 'Escritórios', 'escada A', '2026-10-21', '2027-01-21', 'ok'),
  eq('LE-22', 'Iluminação de emergência', 'Bloco autônomo 2×LED', '1º andar', 'Escada B', 'patamar', '2026-11-15', '2027-02-15', 'ok'),
  eq('LE-23', 'Iluminação de emergência', 'Bloco autônomo 2×LED', '2º andar', 'Escada B', 'patamar', '2026-11-15', '2027-02-15', 'ok'),
  eq('DF-07', 'Detector de fumaça', 'Óptico endereçável', '1º andar', 'Sala de servidores', 'teto', '2026-08-12', '2026-12-12', 'pendente'),
  eq('DF-08', 'Detector de fumaça', 'Óptico endereçável', '2º andar', 'Refeitório', 'teto', '2026-08-12', '2027-02-12', 'ok'),
  eq('AM-02', 'Acionador manual', 'Botoeira tipo quebra-vidro', 'Térreo', 'Galpão 2', 'saída de emergência', '2026-11-02', '2027-05-02', 'ok'),
]

export const instalacoes = [
  { id: 'IN-SADI', tipo: 'Detecção e alarme', detalhe: 'Central do SADI e laço de detectores', andar: 'Térreo', local: 'Portaria', posicao: 'central' },
  { id: 'IN-RH', tipo: 'Hidráulica', detalhe: 'Rede de hidrantes e bomba de incêndio', andar: 'Térreo', local: 'Casa de bombas', posicao: 'bomba principal' },
  { id: 'IN-SPK2', tipo: 'Hidráulica', detalhe: 'Sprinklers do galpão 2', andar: 'Térreo', local: 'Galpão 2', posicao: 'válvula de governo' },
  { id: 'IN-PCF-A', tipo: 'Compartimentação', detalhe: 'Portas corta-fogo da escada A', andar: '1º andar', local: 'Escada A', posicao: 'todos os pavimentos' },
  { id: 'IN-PCF-B', tipo: 'Compartimentação', detalhe: 'Portas corta-fogo da escada B', andar: '2º andar', local: 'Escada B', posicao: 'todos os pavimentos' },
  { id: 'IN-QGBT', tipo: 'Elétrica', detalhe: 'Quadro geral de baixa tensão', andar: 'Térreo', local: 'Sala de painéis', posicao: 'QGBT' },
  { id: 'IN-ILE', tipo: 'Elétrica', detalhe: 'Circuito de iluminação de emergência', andar: '1º andar', local: 'Escritórios', posicao: 'quadro QD-1' },
  { id: 'IN-SIN', tipo: 'Sinalização', detalhe: 'Placas fotoluminescentes de rota de fuga', andar: '2º andar', local: 'Refeitório', posicao: 'rota até escada B' },
]

export function acharItem(id) {
  return [...equipamentos, ...instalacoes].find((e) => e.id === id)
}

export function ondeFica(item) {
  return [item.andar, item.local, item.posicao].filter(Boolean).join(', ')
}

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

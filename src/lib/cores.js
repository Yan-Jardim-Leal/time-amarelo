// Cor por tipo de equipamento: segue a sinalização quando dá (extintor vermelho, rota verde...)
const CORES = {
  Extintor: '#d4241b',
  Hidrante: '#1f6fb2',
  Hidráulica: '#1f6fb2',
  'Iluminação de emergência': '#d99a00',
  Elétrica: '#d99a00',
  'Detector de fumaça': '#7a4fb5',
  'Detecção e alarme': '#7a4fb5',
  'Acionador manual': '#e06a00',
  Compartimentação: '#6b4e2e',
  Sinalização: '#138a4b',
  'Boca-de-incêndio': '#1f6fb2',
  Alarme: '#7a4fb5',
  Gás: '#0f766e',
  Água: '#0369a1',
}
const EXTRA = ['#0f766e', '#be185d', '#4d7c0f', '#9a3412', '#475569']

export function corDoTipo(tipo) {
  if (CORES[tipo]) return CORES[tipo]
  let h = 0
  for (const c of tipo) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return EXTRA[h % EXTRA.length]
}

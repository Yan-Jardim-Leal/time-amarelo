import { enviarPlanta } from './plantas'
import { posicionarPorCodigos } from './elementos-store'

/**
 * Envia a planta e posiciona os equipamentos pelos códigos da prancha.
 * Devolve o texto para avisar a pessoa do que aconteceu.
 */
export async function enviarPlantaEPosicionar(andar, arquivo) {
  const { paginas, marcadores } = await enviarPlanta(andar, arquivo)
  const partes = [`Planta do ${andar} salva${paginas > 1 ? ` (1ª de ${paginas} páginas)` : ''}.`]
  if (marcadores.length) {
    const r = posicionarPorCodigos(andar, marcadores)
    if (r.posicionados.length) partes.push(`${r.posicionados.length} ${r.posicionados.length === 1 ? 'equipamento posicionado' : 'equipamentos posicionados'} pelos códigos da prancha.`)
    if (r.semCadastro.length) partes.push(`${r.semCadastro.length} ${r.semCadastro.length === 1 ? 'código não está cadastrado' : 'códigos não estão cadastrados'}.`)
    if (r.outroAndar.length) partes.push(`${r.outroAndar.join(', ')} ${r.outroAndar.length === 1 ? 'está cadastrado' : 'estão cadastrados'} em outro andar.`)
  }
  return partes.join(' ')
}

import { CalendarClock } from 'lucide-react'
import { finalizado } from '../lib/registros-store'
import { diasAte } from '../lib/elementos-store'
import { dataBR } from '../lib/formatar'

/** Prazo para resolver a anomalia; fica vermelho quando passa e o registro ainda está aberto. */
export default function Prazo({ reg }) {
  const iso = reg.relato.valores.prazo
  const d = diasAte(iso)
  const aberto = !finalizado(reg)
  const atrasado = aberto && d < 0
  const texto = !aberto
    ? `Prazo era ${dataBR(iso)}`
    : d < 0
      ? `Prazo venceu em ${dataBR(iso)}`
      : d === 0
        ? 'Prazo termina hoje'
        : `Prazo até ${dataBR(iso)}, faltam ${d} ${d === 1 ? 'dia' : 'dias'}`
  return (
    <span className={atrasado ? 'prazo prazo-atrasado' : d <= 3 && aberto ? 'prazo prazo-perto' : 'prazo'}>
      <CalendarClock size={13} /> {texto}
      {reg.relato.valores.impacto && <span className="prazo-imp">Impacto {reg.relato.valores.impacto.toLowerCase()}</span>}
    </span>
  )
}

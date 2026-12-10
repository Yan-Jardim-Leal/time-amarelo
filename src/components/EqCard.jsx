import { DoorClosed, Droplets, FireExtinguisher, Siren, Wrench } from 'lucide-react'
import { tipos } from '../data/mock'

const ICONES = {
  extintor: FireExtinguisher,
  carretel: Droplets,
  sadi: Siren,
  porta: DoorClosed,
  tecnica: Wrench,
}

export const ESTADO = {
  ok: { texto: 'Em dia', cor: 'ok' },
  avencer: { texto: 'A vencer', cor: 'warn' },
  vencido: { texto: 'Vencido', cor: 'red' },
  anomalia: { texto: 'Com anomalia', cor: 'red' },
  fora: { texto: 'Fora de serviço', cor: 'red' },
}

export function IconeTipo({ tipo, size = 22 }) {
  const Icone = ICONES[tipo] || Wrench
  return <Icone size={size} strokeWidth={1.8} aria-hidden />
}

// Cabeçalho do equipamento: identifica o que foi lido sem pedir nada ao utilizador
export default function EqCard({ equip }) {
  const estado = ESTADO[equip.estado]
  return (
    <div className="eqcard">
      <span className="eqcard-icon">
        <IconeTipo tipo={equip.tipo} />
      </span>
      <div className="eqcard-text">
        <p className="eqcard-id">
          {equip.id} <span className="muted">· {tipos[equip.tipo].nome}</span>
        </p>
        <p className="muted">{equip.local}</p>
      </div>
      <span className={`state state-${estado.cor}`}>
        <span className="dot" />
        {estado.texto}
      </span>
    </div>
  )
}

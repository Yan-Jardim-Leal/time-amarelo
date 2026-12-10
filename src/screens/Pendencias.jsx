import TopBar from '../components/TopBar'
import { IconeTipo } from '../components/EqCard'
import { LinhaPendencia } from './Home'
import { useNav } from '../lib/navigation'
import { useDados } from '../lib/dados'
import { alertaManutencao, urgencia } from '../data/mock'

// Pendências por idade e criticidade (RF26) e as manutenções que vão vencer (alertas de 60 dias)
export default function Pendencias() {
  const nav = useNav()
  const { pendencias, equipamentos } = useDados()
  const ordem = { alta: 3, media: 2, baixa: 1 }
  const abertas = pendencias
    .filter((p) => p.estado !== 'fechada')
    .sort((a, b) => ordem[urgencia(b)] - ordem[urgencia(a)])
  const avencer = equipamentos
    .map((e) => ({ e, alerta: alertaManutencao(e.proxima) }))
    .filter((x) => x.alerta && x.e.estado !== 'vencido')
    .sort((a, b) => a.alerta.dias - b.alerta.dias)
  const fechadas = pendencias.filter((p) => p.estado === 'fechada').length

  return (
    <div className="screen">
      <TopBar title="Pendências" />
      <div className="page">
        <ul className="rows">
          {abertas.map((p) => (
            <LinhaPendencia key={p.id} p={p} equip={equipamentos.find((e) => e.id === p.equipId)} onClick={() => nav.push('pendencia', { id: p.id })} />
          ))}
          {abertas.length === 0 && <li className="empty">Sem pendências abertas.</li>}
        </ul>

        {avencer.length > 0 && (
          <section>
            <h2 className="label">Manutenções a vencer</h2>
            <ul className="rows">
              {avencer.map(({ e, alerta }) => (
                <li key={e.id}>
                  <button type="button" className="row" onClick={() => nav.push('registo', { equipId: e.id, origem: 'home' })}>
                    <span className="row-icon">
                      <IconeTipo tipo={e.tipo} />
                    </span>
                    <span className="row-main">
                      <span className="row-title">{e.id} · Manutenção</span>
                      <span className="muted small">
                        {e.local} · {alerta.texto}
                      </span>
                    </span>
                    <span className={alerta.urgente ? 'dot dot-red' : 'dot dot-warn'} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {fechadas > 0 && <p className="muted small foot">{fechadas} fechada{fechadas > 1 ? 's' : ''} com evidência</p>}
      </div>
    </div>
  )
}

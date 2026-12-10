import { motion } from 'motion/react'
import { Building2, CloudOff, RefreshCw } from 'lucide-react'
import { IconeTipo } from '../components/EqCard'
import { useNav } from '../lib/navigation'
import { useApp } from '../lib/app-context'
import { useDados } from '../lib/dados'
import { edificio, idadeTexto, urgencia, utilizador } from '../data/mock'

const SEMAFORO = {
  ok: { texto: 'Tudo em dia', cor: 'ok' },
  warn: { texto: 'Atenção', cor: 'warn' },
  red: { texto: 'Ação necessária', cor: 'red' },
}

export default function Home() {
  const app = useApp()
  const visitante = app.perfil === 'visitante'
  return visitante ? <HomeVisitante sair={app.sair} /> : <HomeGestor />
}

function HomeGestor() {
  const nav = useNav()
  const { equipamentos, pendencias, online, porEnviar } = useDados()
  const abertas = pendencias.filter((p) => p.estado === 'aberta' || p.estado === 'a-confirmar')
  const emDia = Math.round((equipamentos.filter((e) => e.estado === 'ok').length / equipamentos.length) * 100)
  const grave = abertas.some((p) => p.estado === 'aberta' && urgencia(p) === 'alta')
  const semaforo = SEMAFORO[grave ? 'red' : abertas.length || equipamentos.some((e) => e.estado === 'avencer') ? 'warn' : 'ok']
  const lista = [...abertas].sort((a, b) => ordem(b) - ordem(a)).slice(0, 3)

  return (
    <div className="screen home">
      <div className="page">
        <header className="home-head">
          <div>
            <p className="muted small">{edificio.nome}</p>
            <h1 className="display">Olá, {utilizador.nome}</h1>
          </div>
          <button type="button" className="icon-btn" onClick={() => nav.push('company')} aria-label="Edifício e definições">
            <Building2 size={24} strokeWidth={1.8} />
          </button>
        </header>

        {(!online || porEnviar > 0) && (
          <p className="offline-pill">
            {online ? <RefreshCw size={16} /> : <CloudOff size={16} />}
            {online ? `A enviar ${porEnviar}…` : porEnviar ? `Sem rede · ${porEnviar} por enviar` : 'Sem rede · pode registar'}
          </p>
        )}

        <motion.section className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <span className={`state state-${semaforo.cor}`}>
            <span className="dot" />
            Estado do edifício
          </span>
          <p className="hero-title">{semaforo.texto}</p>
          <p className="muted">
            {abertas.length} {abertas.length === 1 ? 'pendência aberta' : 'pendências abertas'} · {emDia}% dos equipamentos em dia
          </p>
        </motion.section>

        <section>
          <div className="section-head">
            <h2 className="label">Para tratar</h2>
            <button type="button" className="text-btn inline" onClick={() => nav.push('pendencias')}>
              Ver tudo
            </button>
          </div>
          <ul className="rows">
            {lista.map((p) => (
              <LinhaPendencia key={p.id} p={p} equip={equipamentos.find((e) => e.id === p.equipId)} onClick={() => nav.push('pendencia', { id: p.id })} />
            ))}
            {lista.length === 0 && <li className="empty">Sem pendências. Bom trabalho.</li>}
          </ul>
        </section>
      </div>

      <div className="pinned">
        <button type="button" className="cta" onClick={() => nav.push('scanner')}>
          Escanear equipamento
        </button>
        <button type="button" className="text-btn" onClick={() => nav.push('registo', { origem: 'home' })}>
          Registar sem QR
        </button>
      </div>
    </div>
  )
}

const ordem = (p) => ({ alta: 3, media: 2, baixa: 1 })[urgencia(p)] + (p.estado === 'a-confirmar' ? 0.5 : 0)

export function LinhaPendencia({ p, equip, onClick }) {
  const cor = p.estado === 'a-confirmar' ? 'warn' : { alta: 'red', media: 'warn', baixa: 'ok' }[urgencia(p)]
  return (
    <li>
      <button type="button" className="row" onClick={onClick}>
        <span className="row-icon">{equip && <IconeTipo tipo={equip.tipo} />}</span>
        <span className="row-main">
          <span className="row-title">
            {p.equipId} · {p.titulo}
          </span>
          <span className="muted small">
            {p.estado === 'a-confirmar' ? 'A confirmar' : equip?.local} · {idadeTexto(p.aberta)}
          </span>
        </span>
        <span className={`dot dot-${cor}`} aria-label={`Urgência ${cor}`} />
      </button>
    </li>
  )
}

// Utilizador ocasional (RF15): só duas ações, sem conta e sem histórico
function HomeVisitante({ sair }) {
  const nav = useNav()
  return (
    <div className="screen home">
      <div className="page">
        <header className="home-head">
          <p className="muted small">{edificio.nome}</p>
          <button type="button" className="text-btn inline" onClick={sair}>
            Sair
          </button>
        </header>
        <section className="hero hero-visitante">
          <h1 className="display big">Viu algo errado?</h1>
          <p className="lead">Escaneie o QR do equipamento e diga o que se passa. Não precisa de conta.</p>
        </section>
      </div>
      <div className="pinned">
        <button type="button" className="cta" onClick={() => nav.push('scanner', { visitante: true })}>
          Escanear equipamento
        </button>
        <button type="button" className="text-btn" onClick={() => nav.push('registo', { visitante: true })}>
          Reportar sem QR
        </button>
      </div>
    </div>
  )
}

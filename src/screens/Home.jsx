import { motion } from 'motion/react'
import { Bell, Building2, ChevronRight, QrCode, Siren } from 'lucide-react'
import SignalMark from '../components/SignalMark'
import { useNav } from '../lib/navigation'
import { avisos, empresa, pendencias, usuario } from '../data/mock'

// Entrada orquestrada só na primeira vez que a home aparece.
const LISTA = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }
const ITEM = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
}
const TAP = { scale: 0.97 }

export default function Home() {
  const nav = useNav()
  const criticas = pendencias.filter((p) => p.nivel === 'critico').length

  return (
    <div className="screen home">
      <motion.div className="home-inner" variants={LISTA} initial="hidden" animate="show">
        <motion.header className="home-head" variants={ITEM}>
          <div>
            <p className="home-hello">Olá, {usuario.nome}</p>
            <p className="home-company">{empresa.nome}</p>
          </div>
          <SignalMark size={40} />
        </motion.header>

        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="status-strip"
          onClick={() => nav.push('alerts', { aba: 'pendencias' })}
        >
          <span className={criticas ? 'status-dot status-dot-red' : 'status-dot'} />
          <span>
            <strong>{pendencias.length} pendências</strong>
            {criticas > 0 && `, ${criticas} vencida`}
          </span>
          <ChevronRight size={18} style={{ marginLeft: 'auto' }} />
        </motion.button>

        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="tile tile-scan"
          onClick={() => nav.push('scanner')}
        >
          <span className="tile-scan-icon">
            <QrCode size={44} strokeWidth={1.8} />
          </span>
          <span className="tile-text">
            <span className="display tile-title">Ler QR code</span>
            <span className="tile-desc">Abra a ficha de um equipamento e registre a inspeção</span>
          </span>
        </motion.button>

        <div className="tile-row">
          <motion.button
            type="button"
            variants={ITEM}
            whileTap={TAP}
            className="tile tile-plain"
            onClick={() => nav.push('alerts', { aba: 'pendencias' })}
          >
            <span className="tile-icon">
              <Bell size={24} />
              <span className="badge">{pendencias.length + avisos.length}</span>
            </span>
            <span className="tile-title-sm">Avisos e pendências</span>
          </motion.button>

          <motion.button
            type="button"
            variants={ITEM}
            whileTap={TAP}
            className="tile tile-plain"
            onClick={() => nav.push('company')}
          >
            <span className="tile-icon">
              <Building2 size={24} />
            </span>
            <span className="tile-title-sm">Empresa</span>
          </motion.button>
        </div>

        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="tile tile-incident"
          onClick={() => nav.push('incident', {}, 'modal')}
        >
          <Siren size={28} />
          <span className="tile-text">
            <span className="tile-title-sm">Registrar ocorrência</span>
            <span className="tile-desc">Incêndio, equipamento danificado, rota obstruída</span>
          </span>
        </motion.button>

        <motion.section variants={ITEM} className="home-next">
          <h2 className="section-title">Próximo aviso</h2>
          <button
            type="button"
            className="next-card"
            onClick={() => nav.push('alerts', { aba: 'avisos' })}
          >
            <strong>{avisos[0].titulo}</strong>
            <span>{avisos[0].descricao}</span>
          </button>
        </motion.section>
      </motion.div>
    </div>
  )
}

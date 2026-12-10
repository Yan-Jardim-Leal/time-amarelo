import { AnimatePresence, motion } from 'motion/react'
import { Bell, Building2, CalendarClock, ChevronRight, ClipboardPen, FolderOpen, Map as MapIcon, QrCode, Wrench } from 'lucide-react'
import { useNav } from '../lib/navigation'
import { finalizado, paraAssinar, useRegistros } from '../lib/registros-store'
import { avisos, empresa, iniciais, primeiroNome } from '../data/mock'
import { pendenciasDe, useElementos } from '../lib/elementos-store'
import { usePerfil } from '../lib/perfil'

// Entrada orquestrada só na primeira vez que a home aparece.
const LISTA = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }
const ITEM = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
}
const TAP = { scale: 0.97 }

export default function Home() {
  const nav = useNav()
  const pendencias = pendenciasDe(useElementos())
  const criticas = pendencias.filter((p) => p.nivel === 'critico').length
  const eu = usePerfil()
  const todos = useRegistros()
  const abertos = todos.filter((r) => !finalizado(r))
  const assinar = paraAssinar(todos, eu.nome).length

  return (
    <div className="screen home">
      <motion.div className="home-inner" variants={LISTA} initial="hidden" animate="show">
        <motion.header className="home-head" variants={ITEM}>
          <div>
            <p className="home-hello">Olá, {primeiroNome(eu.nome)}</p>
            <p className="home-company">{empresa.nome}</p>
          </div>
          <motion.button
            type="button"
            className="me-btn"
            whileTap={{ scale: 0.92 }}
            onClick={() => nav.push('perfil')}
            aria-label={assinar ? `Seu perfil, ${assinar} aguardando você` : 'Seu perfil'}
          >
            <span className="avatar avatar-lg">{iniciais(eu.nome)}</span>
            <AnimatePresence>
              {assinar > 0 && (
                <motion.span className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                  {assinar}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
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
            <strong>{pendencias.length} {pendencias.length === 1 ? "pendência" : "pendências"}</strong>
            {criticas > 0 && `, ${criticas} ${criticas === 1 ? "vencida" : "vencidas"}`}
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

        <motion.div variants={ITEM} className="mini-row">
          {[
            ['planta', 'Planta', MapIcon, null],
            ['equipamentos', 'Equipamentos', Wrench, null],
            ['manutencoes', 'Manutenções', CalendarClock, criticas || null],
          ].map(([tela, nome, Icone, n]) => (
            <motion.button key={tela} type="button" whileTap={TAP} className="mini-tile" onClick={() => nav.push(tela)}>
              <span className="tile-icon">
                <Icone size={22} />
                {n && <span className="badge">{n}</span>}
              </span>
              <span>{nome}</span>
            </motion.button>
          ))}
        </motion.div>

        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="tile tile-incident"
          onClick={() => nav.push('registro', {}, 'modal')}
        >
          <ClipboardPen size={28} />
          <span className="tile-text">
            <span className="tile-title-sm">Novo registro</span>
            <span className="tile-desc">Anomalia, manutenção, ocorrência e outros</span>
          </span>
        </motion.button>

        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="tile tile-registros"
          onClick={() => nav.push('registros')}
        >
          <span className="tile-icon">
            <FolderOpen size={24} />
          </span>
          <span className="tile-text">
            <span className="tile-title-sm">Registros</span>
            <span className="tile-desc">
              {abertos.length === 0
                ? 'Nada pendente'
                : `${abertos.length} ${abertos.length === 1 ? 'pendente' : 'pendentes'}${assinar ? `, ${assinar} aguardando você` : ''}`}
            </span>
          </span>
          <ChevronRight size={20} style={{ marginLeft: 'auto' }} />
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

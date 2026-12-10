import { AnimatePresence, motion } from 'motion/react'
import { Bell, Building2, CalendarClock, ChevronRight, ClipboardPen, FolderOpen, Map as MapIcon, QrCode, Wrench, DatabaseBackup } from 'lucide-react'
import { useNav } from '../lib/navigation'
import { finalizado, paraAssinar, useRegistros } from '../lib/registros-store'
import { avisos, iniciais, primeiroNome } from '../data/mock'
import { pendenciasDe, useElementos } from '../lib/elementos-store'
import { pendenciasDePrazos, usePrazos } from '../lib/prazos'
import { usePerfil } from '../lib/perfil'
import { usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'
import TrocarEdificio from '../components/TrocarEdificio'

// Entrada orquestrada só na primeira vez que a home aparece.
const LISTA = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }
const ITEM = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
}
const TAP = { scale: 0.97 }

export default function Home() {
  const nav = useNav()
  const { cargo, pode } = usePermissoes()
  // Prazos legais (próximo simulacro, inspeção regular...) entram junto com as manutenções
  const prazosLegais = usePrazos()
  const pendencias = [...pendenciasDePrazos(prazosLegais), ...pendenciasDe(useElementos())]
  const criticas = pendencias.filter((p) => p.nivel === 'critico').length
  const eu = usePerfil()
  const todos = useRegistros()
  const abertos = todos.filter((r) => !finalizado(r))
  const assinar = paraAssinar(todos, eu.nome).length

  const ATALHOS = [
    { tela: 'alerts', params: { aba: 'pendencias' }, nome: 'Avisos e pendências', Icone: Bell, n: pendencias.length + avisos.length },
    {
      tela: 'registros',
      nome: 'Registros',
      Icone: FolderOpen,
      desc:
        abertos.length === 0
          ? 'Nada pendente'
          : `${abertos.length} ${abertos.length === 1 ? 'pendente' : 'pendentes'}${assinar ? `, ${assinar} aguardando você` : ''}`,
    },
    { tela: 'equipamentos', nome: 'Equipamentos', Icone: Wrench },
    { tela: 'planta', nome: 'Planta', Icone: MapIcon },
    { tela: 'manutencoes', nome: 'Manutenções', Icone: CalendarClock, n: criticas },
    { tela: 'company', nome: 'Empresa', Icone: Building2 },
    ...(pode('exportar') ? [{ tela: 'backup', nome: 'Backup', Icone: DatabaseBackup, desc: 'Guardar ou restaurar todos os dados' }] : []),
  ]

  return (
    <div className="screen home">
      <motion.div className="home-inner" variants={LISTA} initial="hidden" animate="show">
        <motion.header className="home-head" variants={ITEM}>
          <div>
            <p className="home-hello">Olá, {primeiroNome(eu.nome)}</p>
            <p className="home-company">
              <TrocarEdificio />
            </p>
            <span className={cargo.id === 'consultor' ? 'cargo-tag cargo-tag-consultor' : 'cargo-tag'}>{cargo.nome}</span>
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

        {!pode('registrar') && (
          <motion.div variants={ITEM}>
            <SoConsulta />
          </motion.div>
        )}

        {pode('registrar') && (
        <motion.button
          type="button"
          variants={ITEM}
          whileTap={TAP}
          className="tile tile-incident"
          onClick={() => nav.push('registro', {}, 'modal')}
        >
          <ClipboardPen size={24} />
          <span className="tile-text">
            <span className="tile-title-sm">Novo registro</span>
            <span className="tile-desc">Anomalia, manutenção, ocorrência e outros</span>
          </span>
          <ChevronRight size={20} style={{ marginLeft: 'auto' }} />
        </motion.button>
        )}

        <motion.ul variants={ITEM} className="menu">
          {ATALHOS.map(({ tela, params, nome, desc, Icone, n }) => (
            <li key={tela}>
              <button type="button" className="menu-row" onClick={() => nav.push(tela, params)}>
                <span className="tile-icon">
                  <Icone size={20} />
                  {n > 0 && <span className="badge">{n}</span>}
                </span>
                <span className="menu-text">
                  <span className="menu-title">{nome}</span>
                  {desc && <span className="muted small">{desc}</span>}
                </span>
                <ChevronRight size={18} className="menu-chevron" />
              </button>
            </li>
          ))}
        </motion.ul>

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

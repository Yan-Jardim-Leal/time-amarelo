import { motion } from 'motion/react'
import { ChevronRight, ClipboardPen } from 'lucide-react'
import { diasAte, progressoCiclo, statusOp } from '../lib/elementos-store'
import { periodo } from '../data/operacoes'
import { dataBR } from '../lib/formatar'

/** Abre o registro já classificado (RS 5 para equipamento, RS 4 para instalação) com a operação escolhida. */
export function registrarOperacaoDe(nav, el, op) {
  nav.push('registro', { equipamento: el.id, rs: el.categoria === 'instalacao' ? 'RS4' : 'RS5', operacao: op.nome }, 'modal')
}

function quando(op) {
  if (!op.proxima) return 'Sem data'
  const d = diasAte(op.proxima)
  if (d < 0) return `venceu há ${-d} ${-d === 1 ? 'dia' : 'dias'}`
  if (d === 0) return 'vence hoje'
  if (d <= 60) return `em ${d} ${d === 1 ? 'dia' : 'dias'}`
  // Prazos longos em meses ou anos: "em 1796 dias" não diz nada de relance
  const meses = Math.round(d / 30.4)
  if (meses < 24) return `em ${meses} meses`
  return `em ${Math.round(meses / 12)} anos`
}

/**
 * Barra do ciclo: quanto do intervalo entre a última vez e o vencimento já passou.
 * Em dia ela é verde, perto do fim laranja, e em atraso fica cheia e vermelha.
 */
export function Ciclo({ op }) {
  const p = progressoCiclo(op)
  if (p === null) return <span className="op-ciclo op-ciclo-vazio" aria-hidden />
  return (
    <span className={`op-ciclo op-ciclo-${statusOp(op)}`} aria-hidden>
      <motion.span className="op-ciclo-fill" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, p) }} transition={{ type: 'spring', stiffness: 140, damping: 24 }} />
    </span>
  )
}

function Conteudo({ op }) {
  return (
    <>
      <span className="op-top">
        <strong className="op-nome">{op.nome || 'Operação sem nome'}</strong>
        <span className="op-data">{op.proxima ? dataBR(op.proxima) : '—'}</span>
      </span>
      <Ciclo op={op} />
      <span className="op-meta">
        <span>
          {periodo(op.periodicidade)}
          {op.referencia ? `, ${op.referencia}` : ''}
        </span>
        <span className="op-quando">{quando(op)}</span>
      </span>
    </>
  )
}

/**
 * Operações de manutenção de um equipamento ou instalação.
 * Com `onEditar`, cada linha abre o editor; com `onRegistrar`, cada uma ganha o botão de registrar.
 */
export default function ListaOperacoes({ operacoes, onEditar, onRegistrar }) {
  if (!operacoes?.length) return <p className="panel-muted">Nenhuma operação definida.</p>
  return (
    <ul className="ops">
      {operacoes.map((op) => (
        <li key={op.id} className={`op op-${statusOp(op)}`}>
          {onEditar ? (
            <button type="button" className="op-body op-btn" onClick={() => onEditar(op)} aria-label={`Editar ${op.nome}`}>
              <Conteudo op={op} />
              <ChevronRight size={18} className="op-chev" aria-hidden />
            </button>
          ) : (
            <div className="op-body">
              <Conteudo op={op} />
            </div>
          )}
          {onRegistrar && (
            <button type="button" className="op-registrar" onClick={() => onRegistrar(op)}>
              <ClipboardPen size={16} /> Registrar {op.nome.toLowerCase()}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

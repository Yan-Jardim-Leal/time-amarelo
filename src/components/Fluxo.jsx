import { motion } from 'motion/react'
import { Check } from 'lucide-react'

/*
 * Linha do tempo de um registro: Relato, as etapas do RS e Finalizado.
 * `atual` é o índice da etapa pendente (0 = primeira etapa). Para uma prévia, use -1.
 */
export default function Fluxo({ etapas, atual, compacto = false }) {
  const passos = [{ id: 'relato', nome: 'Relato' }, ...etapas, { id: 'fim', nome: 'Finalizado' }]
  // posição do passo pendente dentro de `passos` (o Relato ocupa a posição 0)
  const pos = atual < 0 ? 0 : atual + 1
  const progresso = atual < 0 ? 0 : pos / (passos.length - 1)

  // Com muitas etapas (RS 10) os nomes não cabem embaixo de cada ponto
  const longo = !compacto && passos.length > 6
  const legenda = atual < 0 ? '' : pos >= passos.length - 1 ? 'Finalizado' : `Etapa ${pos} de ${passos.length - 2}: ${passos[pos].nome}`

  const linha = (
    <ol className={compacto ? 'fluxo fluxo-compacto' : 'fluxo'} aria-label="Etapas do registro">
      <span className="fluxo-trilho" aria-hidden>
        <motion.span
          className="fluxo-fill"
          initial={false}
          animate={{ scaleX: progresso }}
          transition={{ type: 'spring', stiffness: 120, damping: 22 }}
        />
      </span>
      {passos.map((p, i) => {
        const feito = atual >= 0 && (i < pos || (p.id === 'fim' && pos === passos.length - 1))
        const agora = atual >= 0 && i === pos && p.id !== 'fim'
        return (
          <li
            key={p.id}
            className={`fluxo-passo${feito ? ' feito' : ''}${agora ? ' agora' : ''}`}
            aria-current={agora ? 'step' : undefined}
          >
            <motion.span
              className="fluxo-dot"
              initial={false}
              animate={{ scale: agora ? 1.15 : 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
            >
              {feito && <Check size={compacto ? 10 : 13} strokeWidth={3.5} />}
            </motion.span>
            {!compacto && !longo && <span className="fluxo-nome">{p.nome}</span>}
            {longo && <span className="sr-only">{p.nome}</span>}
          </li>
        )
      })}
    </ol>
  )

  if (!longo) return linha
  return (
    <div className="fluxo-wrap">
      {linha}
      <p className="fluxo-legenda">{atual < 0 ? passos.slice(1, -1).map((p) => p.nome).join(', ') : legenda}</p>
    </div>
  )
}

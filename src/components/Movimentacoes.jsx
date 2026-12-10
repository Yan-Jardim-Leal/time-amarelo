import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCheck, FilePlus2, FileText, PenLine, Send, StepForward, Users } from 'lucide-react'
import { useNav } from '../lib/navigation'
import { useRegistros } from '../lib/registros-store'
import { rotuloRS } from '../data/registros'

const TIPOS = {
  criado: { icone: FilePlus2, classe: 'mov-criado' },
  etapa: { icone: StepForward, classe: 'mov-etapa' },
  assinantes: { icone: Users, classe: 'mov-assin' },
  pedido: { icone: Send, classe: 'mov-assin' },
  assinatura: { icone: PenLine, classe: 'mov-assin' },
  finalizado: { icone: CheckCheck, classe: 'mov-fim' },
  documento: { icone: FileText, classe: 'mov-doc' },
}

const FILTROS = [
  ['', 'Tudo'],
  ['criado', 'Entradas'],
  ['etapa', 'Etapas'],
  ['assinatura', 'Rubricas e assinaturas'],
  ['finalizado', 'Finalizados'],
  ['documento', 'PDF e impressão'],
]
const GRUPO = { assinantes: 'assinatura', pedido: 'assinatura', assinatura: 'assinatura' }

function dia(iso) {
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date(Date.now() - 86400000)
  if (d.toDateString() === hoje.toDateString()) return 'Hoje'
  if (d.toDateString() === ontem.toDateString()) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

/**
 * Histórico de movimentações dos documentos, do mais recente ao mais antigo.
 * Com `codigo`, mostra só as de um registro.
 */
export default function Movimentacoes({ codigo }) {
  const nav = useNav()
  const todos = useRegistros()
  const [filtro, setFiltro] = useState('')

  const eventos = todos
    .filter((r) => !codigo || r.codigo === codigo)
    .flatMap((r) => (r.eventos || []).map((e, i) => ({ ...e, codigo: r.codigo, rs: r.rs, chave: `${r.codigo}-${i}` })))
    .filter((e) => !filtro || (GRUPO[e.tipo] || e.tipo) === filtro)
    .sort((a, b) => b.em.localeCompare(a.em))

  const grupos = []
  for (const e of eventos) {
    const d = dia(e.em)
    const g = grupos.at(-1)
    if (g?.dia === d) g.itens.push(e)
    else grupos.push({ dia: d, itens: [e] })
  }

  return (
    <div className={codigo ? 'movs movs-doc' : 'movs'}>
      {!codigo && (
        <div className="label-row label-row-flush" role="group" aria-label="Filtrar movimentações">
          {FILTROS.map(([id, nome]) => (
            <button key={id || 'tudo'} type="button" className={filtro === id ? 'chip chip-on' : 'chip'} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
              {nome}
            </button>
          ))}
        </div>
      )}

      {grupos.length === 0 && <p className="reg-empty">Nenhuma movimentação.</p>}

      <AnimatePresence initial={false} mode="popLayout">
        {grupos.map((g) => (
          <motion.section key={g.dia} layout className="mov-dia" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h3 className="section-title">{g.dia}</h3>
            <ol className="mov-list">
              {g.itens.map((e, i) => {
                const t = TIPOS[e.tipo] || TIPOS.documento
                const Icone = t.icone
                return (
                  <motion.li
                    key={e.chave}
                    layout
                    className={`mov ${t.classe}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.025 }}
                  >
                    <span className="mov-ico">
                      <Icone size={15} />
                    </span>
                    <span className="mov-text">
                      <span>{e.texto}</span>
                      <span className="mov-meta">
                        {hora(e.em)}, {e.por}
                      </span>
                    </span>
                    {!codigo && (
                      <button type="button" className="mov-doc-btn" onClick={() => nav.push('registroDetalhe', { codigo: e.codigo })}>
                        <span className="mov-rs">{rotuloRS(e.rs)}</span>
                        {e.codigo}
                      </button>
                    )}
                  </motion.li>
                )
              })}
            </ol>
          </motion.section>
        ))}
      </AnimatePresence>
    </div>
  )
}

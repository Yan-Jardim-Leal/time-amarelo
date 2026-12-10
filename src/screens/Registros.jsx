import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, ClipboardPen, FileDown, Trash2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import Fluxo from '../components/Fluxo'
import Movimentacoes from '../components/Movimentacoes'
import Prazo from '../components/Prazo'
import { useNav } from '../lib/navigation'
import { etapaAtual, etapasDe, finalizado, resumoItens, useLixeira, useRegistros } from '../lib/registros-store'
import { usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'
import { haQuanto } from '../lib/formatar'
import { RS, rotuloRS, termos } from '../data/registros'

export default function Registros({ aba: abaInicial = 'pendentes' }) {
  const nav = useNav()
  const todos = useRegistros()
  const [aba, setAba] = useState(abaInicial)
  const [etiqueta, setEtiqueta] = useState('')
  const { pode } = usePermissoes()
  const naLixeira = useLixeira().length

  const pendentes = todos.filter((r) => !finalizado(r))
  const finalizados = todos.filter(finalizado)

  // Etiquetas na ordem do fluxo: intervenção, custos, rubrica e as próprias de cada RS
  const etiquetas = []
  for (const r of pendentes) {
    const nome = etapaAtual(r).nome
    const e = etiquetas.find((x) => x.nome === nome)
    if (e) e.n += 1
    else etiquetas.push({ nome, n: 1, ordem: r.atual })
  }
  etiquetas.sort((a, b) => a.ordem - b.ordem)

  const lista = aba === 'pendentes' ? pendentes.filter((r) => !etiqueta || etapaAtual(r).nome === etiqueta) : finalizados

  return (
    <div className="screen registros">
      <TopBar
        title="Registros"
        right={
          <div className="topbar-acoes">
            <button type="button" className="icon-btn" aria-label="Exportar registros" onClick={() => nav.push('exportar')}>
              <FileDown size={22} />
            </button>
            {pode('excluir') && (
              <button type="button" className="icon-btn icon-btn-badge" aria-label={`Lixeira, ${naLixeira} ${naLixeira === 1 ? 'registro' : 'registros'}`} onClick={() => nav.push('lixeira')}>
                <Trash2 size={21} />
                {naLixeira > 0 && <span className="badge">{naLixeira}</span>}
              </button>
            )}
            {pode('registrar') && (
              <button type="button" className="icon-btn" aria-label="Novo registro" onClick={() => nav.push('registro', {}, 'modal')}>
                <ClipboardPen size={22} />
              </button>
            )}
          </div>
        }
      />

      {!pode('registrar') && (
        <div className="reg-aviso">
          <SoConsulta />
        </div>
      )}

      <div className="segmented segmented-3" role="tablist">
        {[
          ['pendentes', 'Pendentes', pendentes.length],
          ['finalizados', 'Finalizados', finalizados.length],
          ['historico', 'Histórico', null],
        ].map(([id, nome, n]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} className="seg-btn" onClick={() => setAba(id)}>
            {aba === id && (
              <motion.span layoutId="reg-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />
            )}
            <span className="seg-label">
              {nome} {n !== null && <span className="seg-count">{n}</span>}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {aba === 'pendentes' && etiquetas.length > 0 && (
          <motion.div
            className="label-row"
            role="group"
            aria-label="Filtrar por etapa"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            {[{ nome: '', n: pendentes.length }, ...etiquetas].map((e) => (
              <button
                key={e.nome || 'todas'}
                type="button"
                className={etiqueta === e.nome ? 'chip chip-on' : 'chip'}
                aria-pressed={etiqueta === e.nome}
                onClick={() => setEtiqueta(e.nome)}
              >
                {e.nome || 'Todas'} <span className="chip-n">{e.n}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {aba === 'historico' && (
        <div className="reg-hist">
          <Movimentacoes />
        </div>
      )}

      {aba !== 'historico' && <ul className="reg-list">
        <AnimatePresence initial={false} mode="popLayout">
          {lista.map((r, i) => {
            const etapa = etapaAtual(r)
            return (
              <motion.li
                key={r.codigo}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: Math.min(i, 6) * 0.03, type: 'spring', stiffness: 420, damping: 34 }}
              >
                <button type="button" className="reg-card" onClick={() => nav.push('registroDetalhe', { codigo: r.codigo })}>
                  <div className="reg-top">
                    <span className="rs-badge">{rotuloRS(r.rs)}</span>
                    <span className="reg-code">{r.codigo}</span>
                    {etapa ? (
                      <span className={`stage-pill stage-${etapa.id}`}>{etapa.nome}</span>
                    ) : (
                      <span className="stage-pill stage-fim">Finalizado</span>
                    )}
                  </div>
                  <strong className="reg-title">{RS[r.rs].titulo}</strong>
                  {r.relato.valores.prazo && <Prazo reg={r} />}
                  <span className="reg-desc">{resumoItens(r)}</span>
                  <Fluxo etapas={etapasDe(r)} atual={r.atual} compacto />
                  <span className="reg-meta">
                    {etapa?.assinatura && r.assinantes.some((a) => !a.assinado)
                      ? `Faltam ${r.assinantes.filter((a) => !a.assinado).length} de ${r.assinantes.length} ${termos(r.rs).plural}`
                      : `Aberto ${haQuanto(r.criadoEm)} por ${r.autor}`}
                    <ChevronRight size={16} />
                  </span>
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>}

      {aba !== 'historico' && lista.length === 0 && (
        <div className="reg-empty">
          <p>{aba === 'pendentes' ? 'Nenhum registro pendente.' : 'Nenhum registro finalizado ainda.'}</p>
          {pode('registrar') && (
            <button type="button" className="btn btn-primary" onClick={() => nav.push('registro', {}, 'modal')}>
              Novo registro
            </button>
          )}
        </div>
      )}
    </div>
  )
}

import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarClock, Check, GitBranch, Scale } from 'lucide-react'
import BottomSheet from './BottomSheet'
import ItemPicker from './ItemPicker'
import { useToast } from './Toast'
import { adiarAtos, executarAtos, nomeRS, useAtosPropostos } from '../lib/atos'
import { useElementos } from '../lib/elementos-store'
import { rotuloRS } from '../data/registros'

/**
 * Folha dos atos em cadeia: quando um registro (ou uma etapa dele) obriga a outros atos,
 * mostra cada um com a base legal para a pessoa confirmar. Fica montada uma vez no app.
 */
export default function AtosEmCadeia() {
  const fila = useAtosPropostos()
  const grupo = fila[0]
  return (
    <BottomSheet open={!!grupo} onClose={() => grupo && adiarAtos(grupo.codigo)} label="Próximos atos">
      {grupo && <Conteudo key={`${grupo.codigo}-${grupo.gatilho}`} grupo={grupo} />}
    </BottomSheet>
  )
}

function Conteudo({ grupo }) {
  const toast = useToast()
  const elementos = useElementos()
  const [escolhas, setEscolhas] = useState(() => Object.fromEntries(grupo.propostas.map((p) => [p.chave, { marcado: p.marcado, itens: p.itens || [] }])))

  const mudar = (chave, campo, valor) => setEscolhas((s) => ({ ...s, [chave]: { ...s[chave], [campo]: valor } }))
  // Proposta que pede itens só vale com ao menos um escolhido
  const valida = (p) => escolhas[p.chave].marcado && (!p.escolher || escolhas[p.chave].itens.length > 0)
  const feitas = grupo.propostas.filter(valida)
  const registros = feitas.filter((p) => p.tipo === 'registro').length
  const prazos = feitas.length - registros

  function confirmar() {
    const escolhidas = feitas.map((p) => ({ ...p, itens: escolhas[p.chave].itens }))
    const dispensadas = grupo.propostas.filter((p) => !valida(p))
    const criados = executarAtos(grupo.codigo, escolhidas, dispensadas)
    navigator.vibrate?.(30)
    const partes = [criados.length && `${criados.length} ${criados.length === 1 ? 'registro criado' : 'registros criados'} (${criados.join(', ')})`, prazos && `${prazos} ${prazos === 1 ? 'prazo agendado' : 'prazos agendados'}`]
    toast(partes.filter(Boolean).join(' e ') || 'Atos dispensados. Ficou anotado no registro.')
  }

  const rotuloBotao = () => {
    if (!feitas.length) return 'Dispensar estes atos'
    const p = [registros && `criar ${registros} ${registros === 1 ? 'registro' : 'registros'}`, prazos && `agendar ${prazos} ${prazos === 1 ? 'prazo' : 'prazos'}`].filter(Boolean).join(' e ')
    return p[0].toUpperCase() + p.slice(1)
  }

  return (
    <div className="atos">
      <span className="atos-ico" aria-hidden>
        <GitBranch size={22} />
      </span>
      <h2 className="display sheet-title">Próximos atos</h2>
      <p className="panel-muted">
        Pelo regime de segurança contra incêndio (DL 220/2008), o <strong>{grupo.codigo}</strong> leva a {grupo.propostas.length === 1 ? 'este ato' : 'estes atos'}. Desmarque o
        que não se aplica: fica anotado como dispensado.
      </p>

      <ul className="atos-lista">
        {grupo.propostas.map((p, i) => {
          const e = escolhas[p.chave]
          const candidatos = p.escolher ? elementos.filter((x) => (p.escolher.categoria ? x.categoria === p.escolher.categoria : true) && (p.escolher.tipos ? p.escolher.tipos.includes(x.tipo) : true)) : []
          return (
            <motion.li
              key={p.chave}
              className={e.marcado ? 'ato' : 'ato ato-off'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.05, type: 'spring', stiffness: 420, damping: 32 }}
            >
              <label className="ato-check">
                <input type="checkbox" checked={e.marcado} onChange={(ev) => mudar(p.chave, 'marcado', ev.target.checked)} />
                <span className="ato-txt">
                  <span className="ato-tipo">
                    {p.tipo === 'prazo' ? (
                      <>
                        <CalendarClock size={14} /> Prazo legal
                      </>
                    ) : (
                      <>
                        <span className="rs-badge rs-badge-mini">{rotuloRS(p.rs)}</span> {nomeRS(p.rs)}
                      </>
                    )}
                  </span>
                  <strong>{p.titulo}</strong>
                  <span>{p.descricao}</span>
                  {p.itens?.length > 0 && !p.escolher && <span className="ato-itens">{p.itens.join(', ')}</span>}
                  <span className="ato-base">
                    <Scale size={12} /> {p.base}
                  </span>
                </span>
              </label>
              <AnimatePresence initial={false}>
                {p.escolher && e.marcado && (
                  <motion.div className="ato-picker collapse" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <span className="field-label">{p.escolher.rotulo}</span>
                    {candidatos.length ? (
                      <ItemPicker itens={candidatos} selecionados={e.itens} onChange={(ids) => mudar(p.chave, 'itens', ids)} />
                    ) : (
                      <p className="panel-muted">Nenhum item deste tipo no cadastro.</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          )
        })}
      </ul>

      <motion.button type="button" className={feitas.length ? 'btn btn-primary' : 'btn btn-ghost'} whileTap={{ scale: 0.97 }} onClick={confirmar}>
        {feitas.length > 0 && <Check size={18} />} {rotuloBotao()}
      </motion.button>
      <button type="button" className="link-btn" onClick={() => adiarAtos(grupo.codigo)}>
        Decidir depois
      </button>
    </div>
  )
}

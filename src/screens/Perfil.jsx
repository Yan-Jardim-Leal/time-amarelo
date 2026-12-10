import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, PenLine, Repeat2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import SairDaConta from '../components/SairDaConta'
import { PERMISSOES, cargoDe, useCargos } from '../lib/cargos'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { trocarPerfil, usePerfil } from '../lib/perfil'
import { assinadosPor, paraAssinar, resumoItens, useRegistros } from '../lib/registros-store'
import { dataBR, haQuanto } from '../lib/formatar'
import { iniciais, perfis, primeiroNome } from '../data/mock'
import { RS, rotuloRS, termos } from '../data/registros'

export default function Perfil({ nome }) {
  const nav = useNav()
  const toast = useToast()
  const eu = usePerfil()
  const pessoa = perfis.find((p) => p.nome === (nome || eu.nome)) || eu
  const ehEu = pessoa.nome === eu.nome
  const cargo = cargoDe(pessoa.nome, useCargos())
  const todos = useRegistros()
  const pendentes = paraAssinar(todos, pessoa.nome)
  const assinados = assinadosPor(todos, pessoa.nome)
  const [aba, setAba] = useState('pendentes')
  const lista = aba === 'pendentes' ? pendentes : assinados

  return (
    <div className="screen perfil">
      <TopBar title={ehEu ? 'Seu perfil' : 'Perfil'} />

      <div className="perfil-inner">
        <header className="perfil-head">
          <motion.span layout className="avatar avatar-xl" aria-hidden>
            {iniciais(pessoa.nome)}
          </motion.span>
          <div>
            <h2 className="display perfil-name">{pessoa.nome}</h2>
            <p className="panel-muted">{pessoa.papel}</p>
            <span className={cargo.id === 'consultor' ? 'cargo-tag cargo-tag-consultor' : 'cargo-tag'}>{cargo.nome}</span>
            {ehEu && <span className="you-tag">perfil em uso</span>}
          </div>
        </header>

        <p className="panel-muted perfil-pode">
          {cargo.resumo} Pode: {cargo.pode.map((k) => PERMISSOES[k].toLowerCase()).join('; ')}.
        </p>

        {!ehEu && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              trocarPerfil(pessoa.nome)
              toast(`Agora você está como ${primeiroNome(pessoa.nome)}.`)
            }}
          >
            <Repeat2 size={18} /> Usar este perfil
          </button>
        )}

        <h3 className="section-title">Rubricas e assinaturas</h3>
        <div className="segmented segmented-inline" role="tablist">
          {[
            ['pendentes', 'Pendentes', pendentes.length],
            ['assinados', 'Concluídas', assinados.length],
          ].map(([id, rotulo, n]) => (
            <button key={id} type="button" role="tab" aria-selected={aba === id} className="seg-btn" onClick={() => setAba(id)}>
              {aba === id && <motion.span layoutId="perfil-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
              <span className="seg-label">
                {rotulo} <span className="seg-count">{n}</span>
              </span>
            </button>
          ))}
        </div>

        <ul className="reg-list reg-list-flat">
          <AnimatePresence initial={false} mode="popLayout">
            {lista.map((r, i) => {
              const a = r.assinantes.find((x) => x.nome === pessoa.nome)
              const faltam = r.assinantes.filter((x) => !x.assinado).length
              const T = termos(r.rs)
              return (
                <motion.li
                  key={`${aba}-${r.codigo}`}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: Math.min(i, 6) * 0.04, type: 'spring', stiffness: 420, damping: 34 }}
                >
                  <button type="button" className="reg-card" onClick={() => nav.push('registroDetalhe', { codigo: r.codigo })}>
                    <div className="reg-top">
                      <span className="rs-badge">{rotuloRS(r.rs)}</span>
                      <span className="reg-code">{r.codigo}</span>
                      {aba === 'pendentes' ? (
                        <span className="stage-pill stage-assinatura">
                          <PenLine size={12} /> {T.Verbo}
                        </span>
                      ) : (
                        <span className="stage-pill stage-fim">{T.Feito}</span>
                      )}
                    </div>
                    <strong className="reg-title">{RS[r.rs].titulo}</strong>
                    <span className="reg-desc">{resumoItens(r)}</span>
                    <span className="reg-meta">
                      {aba === 'pendentes'
                        ? `Pedido ${haQuanto(a.pedidoEm)}${faltam > 1 ? `, faltam ${faltam} ${T.plural}` : ''}`
                        : `${T.Feito} em ${dataBR(a.assinado.em)}${a.assinado.modo === 'papel' ? ' no papel' : ''}`}
                      <ChevronRight size={16} />
                    </span>
                  </button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>

        {lista.length === 0 && (
          <p className="reg-empty">
            {aba === 'pendentes'
              ? `Nada pendente${ehEu ? ' para você' : ` para ${primeiroNome(pessoa.nome)}`}.`
              : 'Nada concluído ainda.'}
          </p>
        )}

        {ehEu && (
          <section className="trocar">
            <h3 className="section-title">Entrar como outra pessoa</h3>
            <p className="panel-muted">Para testar o pedido de rubrica chegando em outro perfil.</p>
            <div className="chips">
              {perfis
                .filter((p) => p.nome !== eu.nome)
                .map((p) => (
                  <button
                    key={p.nome}
                    type="button"
                    className="chip"
                    onClick={() => {
                      trocarPerfil(p.nome)
                      toast(`Agora você está como ${primeiroNome(p.nome)}.`)
                    }}
                  >
                    {primeiroNome(p.nome)}
                    {paraAssinar(todos, p.nome).length > 0 && <span className="chip-n"> {paraAssinar(todos, p.nome).length}</span>}
                  </button>
                ))}
            </div>
          </section>
        )}

        {ehEu && (
          <section className="perfil-conta">
            <h3 className="section-title">Conta</h3>
            <SairDaConta />
          </section>
        )}
      </div>
    </div>
  )
}

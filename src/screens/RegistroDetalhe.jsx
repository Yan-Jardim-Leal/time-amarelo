import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useAnimate } from 'motion/react'
import { Clock, Paperclip, PenLine, Send, UserRound } from 'lucide-react'
import TopBar from '../components/TopBar'
import Fluxo from '../components/Fluxo'
import FormField from '../components/FormField'
import SignaturePad from '../components/SignaturePad'
import { useToast } from '../components/Toast'
import { concluirEtapa, etapaAtual, etapasDe, finalizado, pedirAssinatura, useRegistro } from '../lib/registros-store'
import { dataHoraBR, valorCampo } from '../lib/formatar'
import { acharItem, empresa, ondeFica, usuario } from '../data/mock'
import { RS, camposFaltando, rotuloRS, valoresIniciais } from '../data/registros'

const OBS = { k: 'obs', tipo: 'textarea', rotulo: 'Observações', placeholder: 'Opcional' }
const ANEXOS = { k: 'anexos', tipo: 'files', rotulo: 'Anexos' }
const MOLA = { type: 'spring', stiffness: 380, damping: 34 }

export default function RegistroDetalhe({ codigo }) {
  const reg = useRegistro(codigo)
  if (!reg) {
    return (
      <div className="screen">
        <TopBar title="Registro" />
        <p className="reg-empty">Este registro não existe mais.</p>
      </div>
    )
  }

  const def = RS[reg.rs]
  const etapas = etapasDe(reg)
  const atual = etapaAtual(reg)
  const fim = finalizado(reg)

  return (
    <div className="screen detalhe">
      <TopBar title={reg.codigo} />

      <div className="detalhe-inner">
        <header className="detalhe-head">
          <span className="rs-badge rs-badge-lg">{rotuloRS(reg.rs)}</span>
          <div>
            <h2 className="display rs-title">{def.titulo}</h2>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={atual?.id || 'fim'}
                className={`stage-pill stage-${atual?.id || 'fim'}`}
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.9 }}
                transition={MOLA}
              >
                {fim ? 'Finalizado' : `Pendente: ${atual.nome.toLowerCase()}`}
              </motion.span>
            </AnimatePresence>
          </div>
        </header>

        <Fluxo etapas={etapas} atual={reg.atual} />

        <LayoutGroup>
          {/* Etapa pendente primeiro: é o que a pessoa veio fazer */}
          <AnimatePresence mode="popLayout" initial={false}>
            {atual && (
              <motion.section
                key={atual.id}
                layout
                className="panel etapa-atual"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
                transition={MOLA}
              >
                {atual.assinatura ? <EtapaAssinatura reg={reg} etapa={atual} /> : <EtapaForm reg={reg} etapa={atual} />}
              </motion.section>
            )}
            {fim && (
              <motion.section key="fim" layout className="panel fim-banner" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={MOLA}>
                <strong>Registro finalizado</strong>
                <span>Todas as etapas foram concluídas e assinadas.</span>
              </motion.section>
            )}
          </AnimatePresence>

          {reg.itens.length > 0 && (
            <motion.section layout className="panel">
              <h3 className="section-title">{def.alvo === 'instalacoes' ? 'Instalações' : 'Equipamentos'}</h3>
              <ul className="item-list">
                {reg.itens.map((id) => {
                  const it = acharItem(id)
                  return (
                    <li key={id}>
                      <strong>{id}</strong>
                      {it && (
                        <span>
                          {it.tipo}, {it.detalhe}
                          <br />
                          {ondeFica(it)}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </motion.section>
          )}

          <h3 className="section-title historico-title">Histórico</h3>
          <ol className="historico">
            <AnimatePresence initial={false}>
              {[...etapas]
                .filter((e) => reg.etapas[e.id])
                .reverse()
                .map((e) => (
                  <motion.li
                    key={e.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={MOLA}
                  >
                    <Historico nome={e.nome} campos={e.campos} dados={reg.etapas[e.id]} />
                  </motion.li>
                ))}
            </AnimatePresence>
            <motion.li layout>
              <Historico
                nome="Relato"
                campos={def.relato}
                dados={{ ...reg.relato, por: reg.autor, em: reg.criadoEm }}
                extra={`${reg.edificio}`}
              />
            </motion.li>
          </ol>
        </LayoutGroup>
      </div>
    </div>
  )
}

/* ---------- Etapa com campos (intervenção, custos, etc.) ---------- */

function EtapaForm({ reg, etapa }) {
  const toast = useToast()
  const campos = [...etapa.campos, OBS, { ...ANEXOS, rotulo: etapa.dicaAnexos ? 'Anexos (cópia do relatório)' : 'Anexos' }]
  const [valores, setValores] = useState(() => valoresIniciais(etapa.campos))
  const [erros, setErros] = useState([])
  const [scope, animate] = useAnimate()

  function concluir() {
    const faltando = camposFaltando(campos, valores).map((c) => c.k)
    setErros(faltando)
    if (faltando.length) {
      animate(scope.current, { x: [0, -10, 8, -5, 3, 0] }, { duration: 0.35 })
      return
    }
    const { obs = '', anexos = [], ...resto } = valores
    concluirEtapa(reg.codigo, { valores: resto, obs, anexos })
    navigator.vibrate?.(30)
    toast(`${etapa.nome} concluída.`)
  }

  return (
    <div className="etapa" ref={scope}>
      <p className="etapa-label">Agora: {etapa.nome.toLowerCase()}</p>
      <h3 className="display etapa-title">{etapa.pergunta}</h3>
      {etapa.dicaAnexos && <p className="quiz-sub">{etapa.dicaAnexos}</p>}
      <div className="rs-fields">
        {campos.map((c) => (
          <FormField
            key={c.k}
            idBase={`${reg.codigo}-${etapa.id}`}
            campo={c}
            value={valores[c.k]}
            erro={erros.includes(c.k)}
            onChange={(v) => {
              setValores((s) => ({ ...s, [c.k]: v }))
              if (erros.includes(c.k)) setErros((e) => e.filter((k) => k !== c.k))
            }}
          />
        ))}
      </div>
      <p className="form-error" role="alert">
        {erros.length > 0 && 'Preencha os campos marcados.'}
      </p>
      <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={concluir}>
        {etapa.acao}
      </motion.button>
    </div>
  )
}

/* ---------- Assinatura: presencial ou pedida a outra pessoa ---------- */

function EtapaAssinatura({ reg, etapa }) {
  const toast = useToast()
  const [modo, setModo] = useState('presencial')
  const [nome, setNome] = useState(usuario.nome)
  const [imagem, setImagem] = useState('')
  const [extras, setExtras] = useState({})
  const [quem, setQuem] = useState(empresa.brigada[0].nome)
  const [erro, setErro] = useState('')
  const [scope, animate] = useAnimate()

  function balancar(msg) {
    setErro(msg)
    animate(scope.current, { x: [0, -10, 8, -5, 3, 0] }, { duration: 0.35 })
  }

  function assinar() {
    if (!nome.trim()) return balancar('Informe quem está assinando.')
    if (!imagem) return balancar('Falta a assinatura.')
    concluirEtapa(reg.codigo, {
      valores: {},
      obs: extras.obs || '',
      anexos: extras.anexos || [],
      assinatura: { modo: 'presencial', nome: nome.trim(), imagem },
    })
    navigator.vibrate?.([30, 60, 30])
    toast('Registro assinado e finalizado.')
  }

  function pedir() {
    pedirAssinatura(reg.codigo, quem)
    toast(`Pedido de assinatura enviado para ${quem}.`)
  }

  return (
    <div className="etapa" ref={scope}>
      <p className="etapa-label">Agora: assinatura</p>
      <h3 className="display etapa-title">{etapa.pergunta}</h3>

      <AnimatePresence initial={false}>
        {reg.pedidoAssinatura && (
          <motion.p
            className="aguardando"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Clock size={16} /> Aguardando {reg.pedidoAssinatura.nome} desde {dataHoraBR(reg.pedidoAssinatura.em)}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="segmented segmented-inline" role="tablist">
        {[
          ['presencial', 'Presencialmente', PenLine],
          ['pedir', 'Pedir assinatura', Send],
        ].map(([id, rotulo, Icone]) => (
          <button key={id} type="button" role="tab" aria-selected={modo === id} className="seg-btn" onClick={() => setModo(id)}>
            {modo === id && <motion.span layoutId="sig-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
            <span className="seg-label seg-label-icon">
              <Icone size={16} /> {rotulo}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {modo === 'presencial' ? (
          <motion.div
            key="presencial"
            className="rs-fields"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <p className="quiz-sub">Passe o aparelho para quem vai assinar.</p>
            <div className="field">
              <label htmlFor={`${reg.codigo}-nome`}>Nome de quem assina</label>
              <input id={`${reg.codigo}-nome`} className="input" value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={`${reg.codigo}-sig`}>Assinatura</label>
              <SignaturePad id={`${reg.codigo}-sig`} value={imagem} onChange={setImagem} />
            </div>
            <FormField idBase={reg.codigo} campo={OBS} value={extras.obs} onChange={(v) => setExtras((s) => ({ ...s, obs: v }))} />
            <FormField idBase={reg.codigo} campo={ANEXOS} value={extras.anexos} onChange={(v) => setExtras((s) => ({ ...s, anexos: v }))} />
            <p className="form-error" role="alert">
              {erro}
            </p>
            <motion.button type="button" className="btn btn-yellow" whileTap={{ scale: 0.97 }} onClick={assinar}>
              {etapa.acao}
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="pedir"
            className="rs-fields"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
          >
            <p className="quiz-sub">A pessoa recebe o pedido e assina pelo próprio aparelho.</p>
            <ul className="people people-pick" role="radiogroup" aria-label="Quem deve assinar">
              {empresa.brigada.map((p) => (
                <li key={p.nome}>
                  <button type="button" role="radio" aria-checked={quem === p.nome} className={quem === p.nome ? 'pick pick-on' : 'pick'} onClick={() => setQuem(p.nome)}>
                    <span className="avatar" aria-hidden>
                      {p.nome
                        .split(' ')
                        .map((s) => s[0])
                        .join('')}
                    </span>
                    <span className="pick-text">
                      <strong>{p.nome}</strong>
                      <span>{p.papel}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={pedir}>
              <Send size={18} /> Enviar pedido para {quem.split(' ')[0]}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Cartão do histórico ---------- */

function Historico({ nome, campos = [], dados, extra }) {
  const linhas = campos.map((c) => [c.rotulo, valorCampo(c, dados.valores?.[c.k])]).filter(([, v]) => v)
  return (
    <article className="hist-card">
      <header>
        <strong>{nome}</strong>
        <span>{dataHoraBR(dados.em)}</span>
      </header>
      {linhas.length > 0 && (
        <dl>
          {linhas.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {dados.assinatura && (
        <div className="hist-sig">
          {dados.assinatura.imagem ? <img src={dados.assinatura.imagem} alt={`Assinatura de ${dados.assinatura.nome}`} /> : null}
          <span>Assinado presencialmente por {dados.assinatura.nome}</span>
        </div>
      )}
      {dados.obs && <p className="hist-obs">{dados.obs}</p>}
      {dados.anexos?.length > 0 && (
        <ul className="hist-anexos">
          {dados.anexos.map((a) => (
            <li key={a}>
              <Paperclip size={14} /> {a}
            </li>
          ))}
        </ul>
      )}
      <footer>
        <UserRound size={14} /> {dados.por}
        {extra && `, ${extra}`}
      </footer>
    </article>
  )
}

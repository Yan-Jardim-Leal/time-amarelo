import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useAnimate } from 'motion/react'
import { CalendarClock, Check, ChevronRight, FileDown, GitBranch, Paperclip, PenLine, Printer, Scale, Send, Trash2, UserRound } from 'lucide-react'
import TopBar from '../components/TopBar'
import Fluxo from '../components/Fluxo'
import Movimentacoes from '../components/Movimentacoes'
import Prazo from '../components/Prazo'
import FormField, { FotoThumb } from '../components/FormField'
import { fotosDosAnexos, nomeAnexo } from '../lib/anexos'
import SignaturePad from '../components/SignaturePad'
import { useToast } from '../components/Toast'
import {
  alternarAssinante,
  assinarComo,
  concluirEtapa,
  enviarPedidos,
  etapaAtual,
  etapasDe,
  finalizado,
  excluirRegistro,
  finalizarComPapel,
  registroPorCodigo,
  useRegistro,
  useRegistros,
} from '../lib/registros-store'
import { atosPorDecidir, proporAtos, reabrirAtos } from '../lib/atos'
import { usePrazos } from '../lib/prazos'
import { useNav } from '../lib/navigation'
import { pode as podeCargo, usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'
import BottomSheet from '../components/BottomSheet'
import { usePerfil } from '../lib/perfil'
import { exportarPDF, imprimir } from '../lib/pdf'
import { dataBR, dataHoraBR, linhasCampo } from '../lib/formatar'
import { iniciais, perfis, primeiroNome } from '../data/mock'
import { acharItem, ondeFica } from '../lib/elementos-store'
import { RS, camposFaltando, rotuloRS, termos, valoresIniciais } from '../data/registros'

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
      <TopBar title={reg.codigo} right={<DocumentoBotoes reg={reg} compacto />} />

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

        {reg.relato.valores.prazo && <Prazo reg={reg} />}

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
                <span>Todas as etapas foram concluídas e {termos(reg.rs).feito}s.</span>
                <DocumentoBotoes reg={reg} />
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

          <Cadeia reg={reg} />

          <h3 className="section-title historico-title">Histórico</h3>
          <ol className="historico">
            <AnimatePresence initial={false}>
              {[...etapas]
                .filter((e) => reg.etapas[e.id])
                .reverse()
                .map((e) => (
                  <motion.li key={e.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={MOLA}>
                    <Historico nome={e.nome} campos={e.campos} dados={reg.etapas[e.id]} assinantes={e.assinatura ? reg.assinantes : null} termo={termos(reg.rs)} />
                  </motion.li>
                ))}
            </AnimatePresence>
            <motion.li layout>
              <Historico nome="Relato" campos={def.relato} dados={{ ...reg.relato, por: reg.autor, em: reg.criadoEm }} extra={reg.edificio} />
            </motion.li>
          </ol>
        </LayoutGroup>

        <details className="mov-box">
          <summary className="section-title">Movimentações do documento ({(reg.eventos || []).length})</summary>
          <Movimentacoes codigo={reg.codigo} />
        </details>

        <ExcluirRegistro reg={reg} />
      </div>
    </div>
  )
}

/* ---------- Quem não pode concluir a etapa vê o que falta ---------- */

function EtapaAguardando({ etapa }) {
  return (
    <div className="etapa">
      <p className="etapa-label">Agora: {etapa.nome.toLowerCase()}</p>
      <h3 className="display etapa-title">{etapa.pergunta}</h3>
      <SoConsulta texto="Esta etapa é concluída por quem registra. Você acompanha o andamento por aqui." />
    </div>
  )
}

/* ---------- Excluir: vai para a lixeira, com motivo ---------- */

function ExcluirRegistro({ reg }) {
  const nav = useNav()
  const toast = useToast()
  const { pode } = usePermissoes()
  const [aberto, setAberto] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState(false)
  if (!pode('excluir')) return null
  const fim = finalizado(reg)
  const derivados = reg.derivados?.length || 0

  function confirmar() {
    if (motivo.trim().length < 5) return setErro(true)
    excluirRegistro(reg.codigo, motivo)
    toast(`${reg.codigo} foi para a lixeira.`)
    setAberto(false)
    nav.pop()
  }

  return (
    <>
      <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => setAberto(true)}>
        <Trash2 size={18} /> Excluir registro
      </button>
      <BottomSheet open={aberto} onClose={() => setAberto(false)} label="Excluir registro">
        <div className="sair">
          <span className="sair-ico" aria-hidden>
            <Trash2 size={24} />
          </span>
          <h2 className="display sheet-title">Excluir {reg.codigo}?</h2>
          <p className="panel-muted">
            O registro sai das listas, das exportações e dos avisos e vai para a lixeira, onde pode ser restaurado. Fica anotado quem excluiu, quando e por quê.
          </p>
          {fim && (
            <p className="excluir-aviso">
              Este registro está finalizado e faz parte do registo de segurança (DL 220/2008, art. 21.º, n.º 1, al. c). Registos em falta ou desatualizados são
              contraordenação grave (art. 25.º, n.º 1, al. bb). Exclua só se foi lançado por engano.
            </p>
          )}
          {derivados > 0 && (
            <p className="panel-muted">
              {derivados === 1 ? 'O registro gerado a partir dele continua' : `Os ${derivados} registros gerados a partir dele continuam`}; a ligação fica anotada.
            </p>
          )}
          <div className={erro ? 'field field-erro' : 'field'}>
            <label htmlFor="excluir-motivo">
              Motivo<span className="req"> (obrigatório)</span>
            </label>
            <textarea
              id="excluir-motivo"
              className="input"
              rows={2}
              placeholder="Ex.: lançado em duplicado, o certo é o RS5-0377"
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value)
                setErro(false)
              }}
            />
          </div>
          <motion.button type="button" className="btn btn-red" whileTap={{ scale: 0.97 }} onClick={confirmar}>
            <Trash2 size={18} /> Mover para a lixeira
          </motion.button>
          <button type="button" className="btn btn-ghost" onClick={() => setAberto(false)}>
            Manter o registro
          </button>
        </div>
      </BottomSheet>
    </>
  )
}

/* ---------- Atos em cadeia: de onde veio, o que gerou e o que falta decidir ---------- */

function Cadeia({ reg }) {
  const nav = useNav()
  const todos = useRegistros()
  const prazos = usePrazos().filter((p) => p.origem === reg.codigo)
  const porDecidir = atosPorDecidir(reg)

  // Trilha até a origem (RS 1 → RS 3 → este), no máximo 8 passos
  const trilha = []
  for (let r = reg, n = 0; r?.origem && n < 8; n++) {
    const pai = registroPorCodigo(r.origem.codigo)
    if (!pai) break
    trilha.unshift(pai)
    r = pai
  }
  const derivados = (reg.derivados || []).map((d) => ({ ...d, r: todos.find((x) => x.codigo === d.codigo) })).filter((d) => d.r)

  if (!trilha.length && !derivados.length && !prazos.length && !porDecidir.length) return null

  const abrir = (codigo) => nav.push('registroDetalhe', { codigo })

  return (
    <motion.section layout className="panel cadeia">
      <h3 className="section-title">
        <GitBranch size={14} /> Atos em cadeia
      </h3>

      {trilha.length > 0 && (
        <>
          <div className="cadeia-trilha" aria-label="Origem deste registro">
            {trilha.map((r) => (
              <span key={r.codigo} className="cadeia-trilha">
                <button type="button" onClick={() => abrir(r.codigo)}>
                  {r.codigo}
                </button>
                <ChevronRight size={14} />
              </span>
            ))}
            <strong>{reg.codigo}</strong>
          </div>
          <p className="ato-base">
            <Scale size={12} /> {reg.origem.motivo}. {reg.origem.base}.
          </p>
        </>
      )}

      {derivados.length > 0 && (
        <>
          <span className="field-label">Gerou</span>
          <ul className="cadeia-lista">
            {derivados.map((d) => (
              <li key={d.codigo}>
                <button type="button" className="cadeia-item" onClick={() => abrir(d.codigo)}>
                  <span className="rs-badge rs-badge-mini">{rotuloRS(d.r.rs)}</span>
                  <span>
                    <strong>
                      {d.codigo}, {finalizado(d.r) ? 'finalizado' : `pendente: ${etapaAtual(d.r).nome.toLowerCase()}`}
                    </strong>
                    <span>{d.motivo}</span>
                    <small>{d.base}</small>
                  </span>
                  <ChevronRight size={16} className="eq-chev" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {prazos.length > 0 && (
        <>
          <span className="field-label">Prazos agendados</span>
          <ul className="cadeia-lista">
            {prazos.map((p) => (
              <li key={p.id} className="cadeia-item">
                <CalendarClock size={18} />
                <span>
                  <strong>
                    {p.titulo} até {dataBR(p.data)}
                  </strong>
                  <small>{p.feito ? 'Cumprido' : p.base}</small>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {porDecidir.length > 0 && (
        <div className="cadeia-pendente">
          <span>
            {porDecidir.length} {porDecidir.length === 1 ? 'ato por decidir' : 'atos por decidir'}
          </span>
          <button type="button" className="chip" onClick={() => reabrirAtos(reg.codigo)}>
            Decidir agora
          </button>
        </div>
      )}
    </motion.section>
  )
}

/* ---------- Exportar PDF e imprimir ---------- */

function DocumentoBotoes({ reg, compacto = false }) {
  const toast = useToast()
  const [ocupado, setOcupado] = useState('')

  async function rodar(qual, f) {
    setOcupado(qual)
    try {
      await f(reg)
    } catch {
      toast('Não foi possível gerar o documento. Tente de novo.', 'erro')
    } finally {
      setOcupado('')
    }
  }

  if (compacto) {
    return (
      <button type="button" className="icon-btn" aria-label="Exportar PDF" onClick={() => rodar('pdf', exportarPDF)} disabled={!!ocupado}>
        {ocupado ? <span className="spinner" /> : <FileDown size={22} />}
      </button>
    )
  }

  return (
    <div className="doc-btns">
      <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} onClick={() => rodar('pdf', exportarPDF)} disabled={!!ocupado}>
        {ocupado === 'pdf' ? <span className="spinner" /> : <FileDown size={20} />} Exportar PDF
      </motion.button>
      <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} onClick={() => rodar('print', imprimir)} disabled={!!ocupado}>
        {ocupado === 'print' ? <span className="spinner" /> : <Printer size={20} />} Imprimir
      </motion.button>
    </div>
  )
}

/* ---------- Etapa com campos (intervenção, custos, etc.) ---------- */

function EtapaForm({ reg, etapa }) {
  const toast = useToast()
  const campos = [
    ...etapa.campos.map((c) => (c.tipo === 'resultados' ? { ...c, itens: reg.itens } : c)),
    OBS,
    { ...ANEXOS, rotulo: etapa.dicaAnexos ? 'Anexos (cópia do relatório)' : 'Anexos' },
  ]
  // O resultado começa "Conforme" em todos os itens: só se toca no que tiver problema
  const [valores, setValores] = useState(() => ({
    ...valoresIniciais(etapa.campos, reg.relato.valores),
    ...(etapa.campos.some((c) => c.tipo === 'resultados') ? { resultados: Object.fromEntries(reg.itens.map((id) => [id, 'Conforme'])) } : {}),
  }))
  const [erros, setErros] = useState([])
  const [scope, animate] = useAnimate()
  const { pode } = usePermissoes()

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
    // O que esta etapa obriga a fazer a seguir (DL 220/2008): abre a folha "Próximos atos"
    proporAtos(reg.codigo, `etapa:${etapa.id}`, { valores: resto, obs, anexos })
  }

  if (!pode('registrar')) return <EtapaAguardando etapa={etapa} />

  return (
    <div className="etapa" ref={scope}>
      <p className="etapa-label">Agora: {etapa.nome.toLowerCase()}</p>
      <h3 className="display etapa-title">{etapa.pergunta}</h3>
      {etapa.dicaAnexos && <p className="quiz-sub">{etapa.dicaAnexos}</p>}
      {etapa.nota && <p className="etapa-nota">{etapa.nota}</p>}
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

/* ---------- Assinatura: vários assinantes, no app ou no papel ---------- */

function statusAssinante(a, T) {
  if (a.assinado) return { texto: `${T.passado[0].toUpperCase() + T.passado.slice(1)} em ${dataBR(a.assinado.em)}`, classe: 'sig-ok' }
  if (a.pedidoEm) return { texto: 'Aguardando', classe: 'sig-wait' }
  return { texto: 'Pedido não enviado', classe: 'sig-none' }
}

function EtapaAssinatura({ reg, etapa }) {
  const toast = useToast()
  const eu = usePerfil()
  const T = termos(reg.rs)
  const [assinando, setAssinando] = useState(null) // nome de quem está assinando na tela
  const [imagem, setImagem] = useState('')
  const soPapel = !!etapa.soPapel
  const [papel, setPapel] = useState(soPapel)
  const [docs, setDocs] = useState([])
  const [scope, animate] = useAnimate()
  const { pode } = usePermissoes()

  const escolhidos = reg.assinantes
  const assinaram = escolhidos.filter((a) => a.assinado).length
  const semPedido = escolhidos.filter((a) => !a.pedidoEm && !a.assinado).length

  function balancar() {
    animate(scope.current, { x: [0, -10, 8, -5, 3, 0] }, { duration: 0.35 })
  }

  function confirmar(nome) {
    if (!imagem) {
      toast(`Falta a ${T.nome.toLowerCase()}.`, 'erro')
      return balancar()
    }
    const ultima = escolhidos.filter((a) => !a.assinado).length === 1
    assinarComo(reg.codigo, nome, imagem)
    setAssinando(null)
    setImagem('')
    navigator.vibrate?.(ultima ? [30, 60, 30] : 30)
    toast(ultima ? `Todos ${T.passadoPl}. Registro finalizado.` : `${primeiroNome(nome)} ${T.passado}.`)
  }

  function pedir() {
    const n = enviarPedidos(reg.codigo)
    toast(n === 1 ? `Pedido de ${T.nome.toLowerCase()} enviado.` : `${n} pedidos de ${T.nome.toLowerCase()} enviados.`)
  }

  function finalizarPapel() {
    if (soPapel && escolhidos.length === 0) {
      toast('Marque quem assinou o documento.', 'erro')
      return balancar()
    }
    if (docs.length === 0) {
      toast(`Anexe o documento ${T.feito}.`, 'erro')
      return balancar()
    }
    finalizarComPapel(reg.codigo, docs)
    toast(`Registro finalizado com o documento ${T.feito}.`)
  }

  if (!pode('registrar') && !pode('rubricar')) return <EtapaAguardando etapa={{ ...etapa, nome: T.nome, pergunta: etapa.pergunta }} />

  return (
    <div className="etapa" ref={scope}>
      <p className="etapa-label">Agora: {T.nome.toLowerCase()}</p>
      <h3 className="display etapa-title">{etapa.pergunta}</h3>
      <p className="quiz-sub">
        {soPapel
          ? 'A ocorrência exige assinatura formal: imprima o documento, colha as assinaturas à mão e anexe o documento assinado.'
          : `Marque todas as pessoas que precisam ${T.verbo}.`}
      </p>

      {!soPapel && escolhidos.length > 0 && (
        <div className="sig-progress" aria-label={`${assinaram} de ${escolhidos.length} ${T.passadoPl}`}>
          <span>
            {assinaram} de {escolhidos.length} {T.passadoPl}
          </span>
          <span className="sig-bar">
            <motion.span initial={false} animate={{ scaleX: assinaram / escolhidos.length }} transition={MOLA} />
          </span>
        </div>
      )}

      <ul className="signers">
        {perfis.filter((p) => podeCargo('rubricar', p.nome)).map((p) => {
          const a = escolhidos.find((x) => x.nome === p.nome)
          const st = a && (soPapel ? { texto: 'Assina no documento impresso', classe: 'sig-none' } : statusAssinante(a, T))
          const aberto = assinando === p.nome
          return (
            <motion.li key={p.nome} layout="position" className={a ? 'signer signer-on' : 'signer'}>
              <div className="signer-row">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!a}
                  disabled={!!a?.assinado}
                  className="signer-check"
                  onClick={() => {
                    if (aberto) setAssinando(null)
                    alternarAssinante(reg.codigo, p)
                  }}
                >
                  <motion.span className="pick-box" animate={{ scale: a ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.25 }}>
                    {a && <Check size={16} strokeWidth={3} />}
                  </motion.span>
                  <span className="avatar" aria-hidden>
                    {iniciais(p.nome)}
                  </span>
                  <span className="pick-text">
                    <strong>
                      {p.nome}
                      {p.nome === eu.nome && <span className="you-tag">você</span>}
                    </strong>
                    <span className={st ? `sig-status ${st.classe}` : ''}>{st ? st.texto : p.papel}</span>
                  </span>
                </button>
                {!soPapel && a && !a.assinado && !aberto && (
                  <button type="button" className="chip signer-sign" onClick={() => { setAssinando(p.nome); setImagem('') }}>
                    <PenLine size={15} /> {T.Verbo}
                  </button>
                )}
              </div>

              <AnimatePresence initial={false}>
                {aberto && (
                  <motion.div
                    className="signer-pad"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={MOLA}
                  >
                    <p className="quiz-sub">
                      {p.nome === eu.nome ? `${T.imperativo} abaixo.` : `Passe o aparelho para ${primeiroNome(p.nome)} ${T.verbo} presencialmente.`}
                    </p>
                    <SignaturePad id={`${reg.codigo}-sig-${iniciais(p.nome)}`} value={imagem} onChange={setImagem} dica={`${T.imperativo} aqui com o dedo`} />
                    <div className="signer-pad-btns">
                      <button type="button" className="btn btn-ghost" onClick={() => setAssinando(null)}>
                        Cancelar
                      </button>
                      <motion.button type="button" className="btn btn-yellow" whileTap={{ scale: 0.97 }} onClick={() => confirmar(p.nome)}>
                        Confirmar
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          )
        })}
      </ul>

      {!soPapel && (
        <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} disabled={semPedido === 0} onClick={pedir}>
          <Send size={18} />
          {escolhidos.length === 0
            ? `Marque quem deve ${T.verbo}`
            : semPedido === 0
              ? 'Pedidos enviados'
              : `Pedir ${T.nome.toLowerCase()} a ${semPedido} ${semPedido === 1 ? 'pessoa' : 'pessoas'}`}
        </motion.button>
      )}

      <div className={soPapel ? 'paper paper-unico' : 'paper'}>
        <button
          type="button"
          className="paper-toggle"
          aria-expanded={papel}
          onClick={() => !soPapel && setPapel((v) => !v)}
          disabled={soPapel}
        >
          <Printer size={18} />
          <span>
            <strong>{soPapel ? 'Assinatura no documento impresso' : `${T.Verbo} à mão no papel`}</strong>
            <span>
              {soPapel
                ? '1. Imprima ou exporte. 2. Colha as assinaturas. 3. Anexe a foto ou o PDF do documento assinado.'
                : 'Imprima ou exporte o documento com espaço para cada pessoa marcada.'}
            </span>
          </span>
        </button>
        <AnimatePresence initial={false}>
          {papel && (
            <motion.div className="paper-body" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={MOLA}>
              <div className="paper-inner">
                {escolhidos.length === 0 && <p className="quiz-sub">Marque as pessoas acima para o documento sair com os nomes delas.</p>}
                <DocumentoBotoes reg={reg} />
                <FormField
                  idBase={`${reg.codigo}-papel`}
                  campo={{ k: 'docs', tipo: 'files', rotulo: `Documento ${T.feito} (foto ou PDF)` }}
                  value={docs}
                  onChange={setDocs}
                />
                <motion.button type="button" className="btn btn-yellow" whileTap={{ scale: 0.97 }} onClick={finalizarPapel}>
                  Finalizar com documento {T.feito}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ---------- Cartão do histórico ---------- */

function Historico({ nome, campos = [], dados, extra, assinantes, termo }) {
  const linhas = campos.flatMap((c) => linhasCampo(c, dados.valores?.[c.k]))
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
      {campos
        .filter((c) => c.tipo === 'fotos' && dados.valores?.[c.k]?.length)
        .map((c) => (
          <div key={c.k} className="fotos">
            {dados.valores[c.k].map((f) => (
              <FotoThumb key={f} id={f} />
            ))}
          </div>
        ))}
      {assinantes && (
        <ul className="hist-sigs">
          {assinantes.map((a) => (
            <li key={a.nome}>
              {a.assinado?.imagem && <img src={a.assinado.imagem} alt={`${termo.nome} de ${a.nome}`} />}
              <span>
                <strong>{a.nome}</strong>, {termo.passado} {a.assinado?.modo === 'papel' ? 'no papel' : 'no app'}
              </span>
            </li>
          ))}
        </ul>
      )}
      {dados.obs && <p className="hist-obs">{dados.obs}</p>}
      {fotosDosAnexos(dados.anexos).length > 0 && (
        <div className="fotos hist-fotos">
          {fotosDosAnexos(dados.anexos).map((f) => (
            <FotoThumb key={f} id={f} />
          ))}
        </div>
      )}
      {dados.anexos?.length > 0 && (
        <ul className="hist-anexos">
          {dados.anexos.map((a) => (
            <li key={a}>
              <Paperclip size={14} /> {nomeAnexo(a)}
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

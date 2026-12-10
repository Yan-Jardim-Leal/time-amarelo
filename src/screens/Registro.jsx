import { useState } from 'react'
import { AnimatePresence, motion, useAnimate } from 'motion/react'
import {
  Building2,
  Check,
  ChevronLeft,
  CircleSlash,
  FileStack,
  Flame,
  Package,
  QrCode,
  TriangleAlert,
  Wrench,
  X,
} from 'lucide-react'
import FormField from '../components/FormField'
import ItemPicker from '../components/ItemPicker'
import Fluxo from '../components/Fluxo'
import { useLayer, useNav } from '../lib/navigation'
import { criarRegistro, etapasDe } from '../lib/registros-store'
import { proporAtos } from '../lib/atos'
import { acharItem, ondeFica, useElementos } from '../lib/elementos-store'
import { PERGUNTAS, RS, camposFaltando, rotuloRS, valoresIniciais } from '../data/registros'

/*
 * Quiz que classifica o registro entre RS 1 e RS 10 e coleta só o relato inicial:
 *
 *   Início ─┬─ Anomalia ──── instalação (RS 2) | equipamento ou sistema (RS 3)
 *           ├─ Manutenção ── instalação (RS 4) | equipamento ou sistema (RS 5)
 *           ├─ Ocorrência ── RS 7 → usaram equipamentos? → quais? → RS 5 com esses equipamentos
 *           └─ Outros ────── RS 1 | RS 6 | RS 8 | RS 9 | RS 10
 *
 * RS 2 a RS 5 começam escolhendo os itens cadastrados. O relato termina com observações e
 * anexos opcionais e o registro vai para Pendentes, onde seguem as etapas.
 */

const ICONES = {
  anomalia: TriangleAlert,
  manutencao: Wrench,
  ocorrencia: Flame,
  outros: FileStack,
  instalacao: Building2,
  equipamento: Package,
  sim: Check,
  nao: CircleSlash,
}

const PASSO = {
  enter: (dir) => ({ x: dir * 56, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir * -56, opacity: 0 }),
}
const PASSO_T = { type: 'spring', stiffness: 380, damping: 36 }

const OBS = { k: 'obs', tipo: 'textarea', rotulo: 'Observações' }
const ANEXOS = { k: 'anexos', tipo: 'files', rotulo: 'Anexos' }

function separarRelato(valores) {
  const { obs = '', anexos = [], ...resto } = valores
  return { valores: resto, obs, anexos }
}

export default function Registro({ equipamento: equipQR, rs: rsDireto, operacao }) {
  const nav = useNav()
  const layer = useLayer()

  // Vindo de uma operação (ficha ou agenda), o registro já começa classificado, com o item
  // e a operação escolhidos: abre direto no relato, e voltar leva à escolha dos itens.
  const direto = rsDireto && equipQR
  const [hist, setHist] = useState(() =>
    direto
      ? [
          { tipo: 'itens', rs: rsDireto },
          { tipo: 'relato', rs: rsDireto },
        ]
      : [{ tipo: 'pergunta', id: 'inicio' }],
  )
  const [caminho, setCaminho] = useState(() => (direto ? [rotuloRS(rsDireto)] : []))
  const [dir, setDir] = useState(1)
  const [itens, setItens] = useState(() => (direto ? { [rsDireto]: [equipQR] } : {})) // rs -> ids escolhidos
  const [relatos, setRelatos] = useState(() => (direto ? { [rsDireto]: { ...valoresIniciais(RS[rsDireto].relato), operacao } } : {})) // rs -> valores do relato
  const [usados, setUsados] = useState(equipQR ? [equipQR] : [])
  const [criados, setCriados] = useState(null)

  const passo = hist[hist.length - 1]

  function ir(novo, rotulo) {
    setDir(1)
    setHist((h) => [...h, novo])
    setCaminho((c) => [...c, rotulo])
  }

  function voltar() {
    if (hist.length === 1) return nav.pop()
    setDir(-1)
    setHist((h) => h.slice(0, -1))
    setCaminho((c) => c.slice(0, -1))
  }

  function abrirRS(rs, rotulo) {
    const def = RS[rs]
    if (!relatos[rs]) setRelatos((r) => ({ ...r, [rs]: valoresIniciais(def.relato) }))
    if (def.alvo) {
      // Vindo do QR code, o equipamento lido já começa marcado
      if (!itens[rs]) setItens((s) => ({ ...s, [rs]: def.alvo === 'equipamentos' && equipQR ? [equipQR] : [] }))
      ir({ tipo: 'itens', rs }, rotulo)
    } else {
      ir({ tipo: 'relato', rs }, rotulo)
    }
  }

  function escolher(opcao) {
    const p = opcao.proximo
    const rotulo = opcao.codigo ? rotuloRS(opcao.codigo) : opcao.rotulo || opcao.nome
    if (p.rs) abrirRS(p.rs, rotulo)
    else if (p.usados) ir({ tipo: 'usados' }, rotulo)
    else if (p.enviar) enviarOcorrencia(false)
    else ir({ tipo: 'pergunta', id: p.pergunta }, rotulo)
  }

  function enviar(lista) {
    const novos = []
    for (const { rs, itens: ids, relato, origem } of lista) {
      novos.push(
        criarRegistro({
          rs,
          itens: ids ?? itens[rs] ?? [],
          relato: relato ?? separarRelato(relatos[rs] || {}),
          // origem.indice liga a um registro criado antes nesta mesma lista (o RS 7, para o RS 5 e o RS 8)
          origem: origem && novos[origem.indice ?? novos.length - 1] ? { codigo: novos[origem.indice ?? novos.length - 1].codigo, ...origem } : null,
        }),
      )
    }
    navigator.vibrate?.(40)
    setDir(1)
    setCriados(novos)
    // Atos que o próprio relato já obriga (ex.: emergência também é ocorrência); os gerados acima já foram decididos
    for (const r of novos) if (!r.origem) proporAtos(r.codigo, 'relato')
  }

  // RS 8 aberto a partir da pergunta "Chamaram os bombeiros?" (e não pelo menu Outros)
  const naOcorrencia = hist.some((h) => h.id === 'chamouBombeiros')

  function depoisDoRelato(rs) {
    if (rs === 'RS7') ir({ tipo: 'pergunta', id: 'usouEquipamentos' }, 'Relato')
    else if (rs === 'RS8' && naOcorrencia) enviarOcorrencia(true)
    else enviar([{ rs }])
  }

  /**
   * Ocorrência (RS 7) e o que ela puxa no mesmo envio:
   *   usaram equipamentos → RS 5 para repor; chamaram os bombeiros → RS 8 com o relatório deles.
   * Os dois ficam ligados ao RS 7 (atos em cadeia, DL 220/2008, art. 21.º, n.º 1, al. c).
   */
  function enviarOcorrencia(comBombeiros) {
    const rs7 = separarRelato(relatos.RS7 || {})
    const base = 'DL 220/2008, art. 21.º, n.º 1, al. c)'
    const lista = [{ rs: 'RS7', relato: { ...rs7, valores: { ...rs7.valores, bombeiros: comBombeiros ? 'Sim' : 'Não' } } }]
    if (hist.some((h) => h.tipo === 'usados') && usados.length) {
      lista.push({
        rs: 'RS5',
        itens: usados,
        origem: { indice: 0, regra: 'ocorrencia-equipamentos', motivo: 'Equipamentos usados na ocorrência voltam à manutenção', base },
        relato: { valores: { operacao: 'Reposição após ocorrência' }, obs: `Equipamentos usados na ocorrência. ${rs7.obs}`.trim(), anexos: [] },
      })
    }
    if (comBombeiros) {
      const rs8 = separarRelato(relatos.RS8 || {})
      lista.push({
        rs: 'RS8',
        origem: { indice: 0, regra: 'ocorrencia-bombeiros', motivo: 'Os bombeiros foram chamados na ocorrência', base },
        relato: { ...rs8, obs: rs8.obs || `Intervenção dos bombeiros na ocorrência. ${rs7.obs}`.trim() },
      })
    }
    enviar(lista)
  }

  const chavePasso = criados ? 'fim' : `${hist.length}-${passo.tipo}-${passo.id || passo.rs || ''}`

  return (
    <div className="registro">
      <div className="grabber" onPointerDown={layer?.startDrag} />
      <header className="quiz-head">
        <button
          type="button"
          className="icon-btn"
          onClick={voltar}
          aria-label="Voltar ao passo anterior"
          style={{ visibility: hist.length === 1 || criados ? 'hidden' : 'visible' }}
        >
          <ChevronLeft size={26} />
        </button>
        <ol className="trail" aria-label="Respostas até aqui">
          <AnimatePresence initial={false} mode="popLayout">
            {(caminho.length === 0 || criados) && (
              <motion.li key="novo" layout className="trail-item trail-now" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {criados ? 'Enviado' : 'Novo registro'}
              </motion.li>
            )}
            {!criados &&
              caminho.map((r, i) => (
                <motion.li
                  key={`${i}-${r}`}
                  layout
                  className={i === caminho.length - 1 ? 'trail-item trail-now' : 'trail-item'}
                  initial={{ opacity: 0, scale: 0.6, x: 12 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                >
                  {r}
                </motion.li>
              ))}
          </AnimatePresence>
        </ol>
        <button type="button" className="icon-btn" onClick={nav.pop} aria-label="Fechar">
          <X size={24} />
        </button>
      </header>

      <div className="quiz-stage">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={chavePasso}
            className="quiz-step"
            custom={dir}
            variants={PASSO}
            initial="enter"
            animate="center"
            exit="exit"
            transition={PASSO_T}
          >
            {criados ? (
              <Enviado
                criados={criados}
                onVer={(codigo) => {
                  nav.pop()
                  nav.push(codigo ? 'registroDetalhe' : 'registros', codigo ? { codigo } : {})
                }}
                onInicio={nav.popToRoot}
              />
            ) : passo.tipo === 'pergunta' ? (
              <Pergunta
                pergunta={PERGUNTAS[passo.id]}
                contexto={passo.id === 'inicio' ? equipQR : null}
                onEscolher={escolher}
              />
            ) : passo.tipo === 'itens' ? (
              <EscolherItens
                rs={passo.rs}
                selecionados={itens[passo.rs] || []}
                onChange={(ids) => setItens((s) => ({ ...s, [passo.rs]: ids }))}
                onContinuar={() => ir({ tipo: 'relato', rs: passo.rs }, `${itens[passo.rs].length} ${itens[passo.rs].length === 1 ? 'item' : 'itens'}`)}
              />
            ) : passo.tipo === 'relato' ? (
              <Relato
                rs={passo.rs}
                itens={itens[passo.rs] || []}
                valores={relatos[passo.rs] || {}}
                onChange={(v) => setRelatos((r) => ({ ...r, [passo.rs]: v }))}
                onAlterarItens={voltar}
                naOcorrencia={naOcorrencia}
                onEnviar={() => depoisDoRelato(passo.rs)}
              />
            ) : (
              <EscolherUsados
                selecionados={usados}
                onChange={setUsados}
                onContinuar={() => ir({ tipo: 'pergunta', id: 'chamouBombeiros' }, `${usados.length} ${usados.length === 1 ? 'equipamento' : 'equipamentos'}`)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ---------- Pergunta de múltipla escolha ---------- */

function Pergunta({ pergunta, contexto, onEscolher }) {
  const [escolhido, setEscolhido] = useState(null)

  function tocar(o) {
    if (escolhido) return
    setEscolhido(o.id)
    // Uma pausa curta para a escolha "assentar" antes de avançar, como no Typeform
    setTimeout(() => onEscolher(o), 260)
  }

  return (
    <div className="quiz-pad">
      {contexto && (
        <p className="quiz-context">
          <QrCode size={16} /> Equipamento {contexto} lido pelo QR code
        </p>
      )}
      <h2 className="display quiz-title">{pergunta.titulo}</h2>
      {pergunta.subtitulo && <p className="quiz-sub">{pergunta.subtitulo}</p>}

      <div className={pergunta.opcoes.length > 2 && !pergunta.opcoes[0].codigo ? 'options options-grid' : 'options'}>
        {pergunta.opcoes.map((o, i) => {
          const Icone = ICONES[o.icone]
          const ativo = escolhido === o.id
          return (
            <motion.button
              key={o.id}
              type="button"
              className={`option option-${o.id}${ativo ? ' option-on' : ''}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: escolhido && !ativo ? 0.35 : 1, y: 0, scale: ativo ? 1.02 : 1 }}
              transition={{ delay: escolhido ? 0 : 0.05 + i * 0.045, type: 'spring', stiffness: 420, damping: 30 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => tocar(o)}
            >
              {o.codigo ? (
                <span className="rs-badge">{rotuloRS(o.codigo)}</span>
              ) : (
                Icone && (
                  <span className="option-icon">
                    <Icone size={24} />
                  </span>
                )
              )}
              <span className="option-text">
                <span className="option-name">{o.nome}</span>
                <span className="option-desc">{o.desc}</span>
              </span>
              <AnimatePresence>
                {ativo && (
                  <motion.span
                    className="option-check"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 20 }}
                  >
                    <Check size={16} strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- RS 2 a RS 5: escolher os itens cadastrados ---------- */

function CabecalhoRS({ rs, subtitulo }) {
  return (
    <div className="rs-head">
      <span className="rs-badge rs-badge-lg">{rotuloRS(rs)}</span>
      <div>
        <h2 className="display rs-title">{RS[rs].titulo}</h2>
        {subtitulo && <p className="quiz-sub">{subtitulo}</p>}
      </div>
    </div>
  )
}

function EscolherItens({ rs, selecionados, onChange, onContinuar }) {
  const ehEquip = RS[rs].alvo === 'equipamentos'
  const todos = useElementos()
  const itens = todos.filter((e) => e.categoria === (ehEquip ? 'equipamento' : 'instalacao'))
  const n = selecionados.length
  return (
    <div className="quiz-pad">
      <CabecalhoRS rs={rs} subtitulo={ehEquip ? 'Quais equipamentos ou sistemas?' : 'Quais instalações?'} />
      <ItemPicker itens={itens} selecionados={selecionados} onChange={onChange} />
      <div className="quiz-footer">
        <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} disabled={n === 0} onClick={onContinuar}>
          {n === 0 ? 'Escolha ao menos um' : `Continuar com ${n} ${n === 1 ? 'item' : 'itens'}`}
        </motion.button>
      </div>
    </div>
  )
}

/* ---------- Relato: campos mínimos, observações e anexos ---------- */

function Relato({ rs, itens, valores, onChange, onAlterarItens, onEnviar, naOcorrencia }) {
  const def = RS[rs]
  const obs = { ...OBS, placeholder: def.dica || 'Opcional', obrigatorio: !!def.obsObrigatoria, rotulo: def.obsObrigatoria ? 'Descrição da ocorrência' : 'Observações' }
  const campos = [...def.relato.map((c) => (c.tipo === 'operacao' ? { ...c, itens } : c)), obs, ANEXOS]
  const [erros, setErros] = useState([])
  const [scope, animate] = useAnimate()

  function enviar() {
    const faltando = camposFaltando(campos, valores).map((c) => c.k)
    setErros(faltando)
    if (faltando.length) {
      animate(scope.current, { x: [0, -10, 8, -5, 3, 0] }, { duration: 0.35 })
      document.querySelector('.registro .field-erro')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    onEnviar()
  }

  return (
    <div className="quiz-pad">
      <CabecalhoRS rs={rs} subtitulo={def.resumo} />

      {itens.length > 0 && (
        <div className="chosen">
          <div className="chosen-head">
            <span className="field-label">{itens.length === 1 ? 'Item escolhido' : `${itens.length} itens escolhidos`}</span>
            <button type="button" className="link-btn" onClick={onAlterarItens}>
              Alterar
            </button>
          </div>
          <ul>
            {itens.map((id) => {
              const it = acharItem(id)
              return (
                <li key={id}>
                  <strong>{id}</strong> {it && <span>{ondeFica(it)}</span>}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="rs-fields">
        {campos.map((c) => (
          <FormField
            key={c.k}
            idBase={rs}
            campo={c}
            value={valores[c.k]}
            erro={erros.includes(c.k)}
            onChange={(v) => {
              onChange({ ...valores, [c.k]: v })
              if (erros.includes(c.k)) setErros((e) => e.filter((k) => k !== c.k))
            }}
          />
        ))}
      </div>

      <div className="next-steps">
        <span className="field-label">Depois de enviar, o registro segue estas etapas</span>
        <Fluxo etapas={etapasDe({ rs })} atual={-1} />
      </div>

      <div className="quiz-footer" ref={scope}>
        <p className="form-error" role="alert">
          {erros.length > 0 && 'Preencha os campos marcados.'}
        </p>
        <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={enviar}>
          {rs === 'RS7' ? 'Continuar' : rs === 'RS8' && naOcorrencia ? 'Enviar ocorrência e intervenção' : 'Enviar para pendentes'}
        </motion.button>
      </div>
    </div>
  )
}

/* ---------- Ocorrência: equipamentos usados ---------- */

function EscolherUsados({ selecionados, onChange, onContinuar }) {
  const equipamentos = useElementos().filter((e) => e.categoria === 'equipamento')
  const n = selecionados.length
  return (
    <div className="quiz-pad">
      <h2 className="display quiz-title">Quais equipamentos foram usados?</h2>
      <p className="quiz-sub">Eles entram em Pendentes juntos, num registro de manutenção (RS 5).</p>
      <ItemPicker itens={equipamentos} selecionados={selecionados} onChange={onChange} />
      <div className="quiz-footer">
        <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} disabled={n === 0} onClick={onContinuar}>
          {n === 0 ? 'Escolha ao menos um' : `Continuar com ${n} ${n === 1 ? 'equipamento' : 'equipamentos'}`}
        </motion.button>
      </div>
    </div>
  )
}

/* ---------- Enviado ---------- */

function Enviado({ criados, onVer, onInicio }) {
  return (
    <div className="quiz-pad success">
      <svg viewBox="0 0 96 96" width="104" height="104" aria-hidden>
        <motion.circle
          cx="48"
          cy="48"
          r="42"
          fill="var(--atencao-claro)"
          stroke="var(--sinal-escuro)"
          strokeWidth="5"
          initial={{ pathLength: 0, scale: 0.6 }}
          animate={{ pathLength: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
        />
        <motion.path
          d="M30 50 43 62 67 36"
          fill="none"
          stroke="var(--grafite)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.45, duration: 0.35, ease: 'easeOut' }}
        />
      </svg>
      <h2 className="display success-title">Enviado para pendentes</h2>
      <p className="success-text">
        {criados.length === 1
          ? `Próxima etapa: ${RS[criados[0].rs].etapas[0].nome.toLowerCase()}.`
          : 'Cada registro segue as próprias etapas.'}
      </p>
      <ul className="codes">
        {criados.map((s, i) => (
          <motion.li
            key={s.codigo}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.7 + i * 0.1, type: 'spring', stiffness: 400, damping: 26 }}
          >
            <button type="button" className="protocolo" onClick={() => onVer(s.codigo)}>
              {s.codigo}
              <span>
                {RS[s.rs].titulo}, aguardando {RS[s.rs].etapas[0].nome.toLowerCase()}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
      <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={() => onVer(criados.length === 1 ? criados[0].codigo : null)}>
        {criados.length === 1 ? 'Abrir registro' : 'Ver pendentes'}
      </motion.button>
      <button type="button" className="link-btn" onClick={onInicio}>
        Voltar ao início
      </button>
    </div>
  )
}

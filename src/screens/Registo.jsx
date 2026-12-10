import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, CloudOff, ImagePlus, TriangleAlert, Wrench } from 'lucide-react'
import EqCard from '../components/EqCard'
import { useNav } from '../lib/navigation'
import { useDados } from '../lib/dados'
import { edificio, formatarData, HOJE, somarMeses, tipos } from '../data/mock'

/*
 * O fluxo que resolve o problema do registo: depois do QR, uma pergunta por ecrã.
 *   manutenção: 2 toques (Manutenção, Confirmar)
 *   anomalia:   3 toques (Anomalia, o que se passa, Enviar)
 * O registo (RS3, RS5...) nasce já preenchido: data, hora, autor, edifício e equipamento.
 */

const GENERICAS = ['Danificado', 'Fora do lugar', 'Acesso obstruído', 'Não funciona']
const PASSO = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8, transition: { duration: 0.12 } },
  transition: { type: 'spring', stiffness: 380, damping: 34 },
}

export default function Registo({ equipId = null, visitante = false, origem = 'home' }) {
  const nav = useNav()
  const { equipamentos, online, registar } = useDados()
  const equip = equipamentos.find((e) => e.id === equipId) || null

  const [acao, setAcao] = useState(visitante ? 'anomalia' : null)
  const [natureza, setNatureza] = useState(equip ? null : visitante ? 'seguranca' : null)
  const [foto, setFoto] = useState(null)
  const [escolha, setEscolha] = useState(null)
  const [outro, setOutro] = useState('')
  const [contacto, setContacto] = useState('')
  const [resultado, setResultado] = useState(null)
  const [etapa, setEtapa] = useState(equip ? (visitante ? 'detalhe' : 'acao') : 'foto')

  useEffect(() => () => foto && URL.revokeObjectURL(foto), [foto])

  // Ordem dos ecrãs consoante o que já se sabe (QR = equipamento conhecido)
  const ordem = useMemo(() => {
    if (equip) return visitante ? ['detalhe'] : ['acao', 'detalhe']
    return visitante ? ['foto', 'detalhe'] : ['foto', 'acao', 'natureza', 'detalhe']
  }, [equip, visitante])

  const indice = ordem.indexOf(etapa)
  const seguinte = () => setEtapa(ordem[indice + 1])
  const voltar = () => (indice > 0 && !resultado ? setEtapa(ordem[indice - 1]) : nav.pop())

  const anomalias = (equip ? tipos[equip.tipo] : natureza === 'tecnica' ? tipos.tecnica : null)?.anomalias ?? GENERICAS
  const opcoes = [...anomalias.map((a) => (typeof a === 'string' ? { texto: a } : a)), { texto: 'Outro', livre: true }]
  const atual = opcoes.find((o) => o.texto === escolha)
  const textoFinal = atual?.livre ? outro.trim() : escolha
  const meses = equip ? tipos[equip.tipo].meses : 12

  function escolherFoto(e) {
    const ficheiro = e.target.files?.[0]
    if (ficheiro) setFoto(URL.createObjectURL(ficheiro))
  }

  function enviar() {
    const r = registar({
      equipId,
      acao,
      natureza: natureza || 'seguranca',
      texto: acao === 'manutencao' ? 'Manutenção' : textoFinal,
      incendio: !!atual?.incendio,
      foto: !!foto,
      visitante,
    })
    navigator.vibrate?.(30)
    setResultado(r)
    setEtapa('feito')
  }

  const podeEnviar = acao === 'manutencao' || (!!textoFinal && (!atual?.livre || outro.trim().length > 1))

  return (
    <div className="screen registo">
      <header className="reg-head">
        <button type="button" className="icon-btn" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={28} strokeWidth={2} />
        </button>
        {!online && (
          <span className="offline-pill">
            <CloudOff size={16} /> Sem rede
          </span>
        )}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={etapa} className="reg-body" {...PASSO}>
          {etapa === 'foto' && (
            <>
              <h1 className="display">Tire uma foto</h1>
              <p className="lead">Do equipamento ou do problema. Depois é só escolher o que se passa.</p>
              <div className="reg-fill">
                <label className="photo-drop">
                  <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { escolherFoto(e); if (e.target.files?.[0]) seguinte() }} />
                  <ImagePlus size={36} strokeWidth={1.5} />
                  <span>Abrir câmara</span>
                </label>
              </div>
              <button type="button" className="text-btn" onClick={seguinte}>
                Continuar sem foto
              </button>
            </>
          )}

          {etapa === 'acao' && (
            <>
              {equip && <EqCard equip={equip} />}
              <h1 className="display">O que quer registar?</h1>
              <div className="choices">
                <Escolha titulo="Manutenção" texto="Foi feita uma intervenção" onClick={() => { setAcao('manutencao'); seguinte() }} />
                <Escolha titulo="Anomalia" texto="Algo não está bem" onClick={() => { setAcao('anomalia'); seguinte() }} />
              </div>
            </>
          )}

          {etapa === 'natureza' && (
            <>
              <h1 className="display">É um equipamento de…</h1>
              <div className="choices">
                <Escolha titulo="Segurança" texto="Extintor, carretel, deteção, porta" onClick={() => { setNatureza('seguranca'); seguinte() }} />
                <Escolha titulo="Instalação técnica" texto="Climatização, eletricidade, água" onClick={() => { setNatureza('tecnica'); seguinte() }} />
              </div>
            </>
          )}

          {etapa === 'detalhe' && acao === 'anomalia' && (
            <>
              {equip && <EqCard equip={equip} />}
              <h1 className="display">O que se passa?</h1>
              <div className="chips" role="radiogroup" aria-label="Anomalia">
                {opcoes.map((o) => (
                  <button
                    key={o.texto}
                    type="button"
                    role="radio"
                    aria-checked={escolha === o.texto}
                    className={escolha === o.texto ? 'chip on' : 'chip'}
                    onClick={() => setEscolha(o.texto)}
                  >
                    {o.texto}
                  </button>
                ))}
              </div>
              {atual?.livre && (
                <input className="input" autoFocus placeholder="Descreva em poucas palavras" value={outro} onChange={(e) => setOutro(e.target.value)} />
              )}
              {atual?.incendio && (
                <p className="note note-warn">
                  <TriangleAlert size={18} /> Vai abrir uma ocorrência RS7 e o extintor fica fora de serviço até ser recarregado.
                </p>
              )}
              <Foto foto={foto} onChange={escolherFoto} rotulo="Adicionar foto" />
              {visitante && (
                <div className="field">
                  <input className="input" inputMode="email" placeholder="E-mail ou telefone (opcional)" value={contacto} onChange={(e) => setContacto(e.target.value)} />
                  <p className="muted small">Só para o avisarmos quando estiver resolvido.</p>
                </div>
              )}
              <div className="pinned">
                <button type="button" className="cta" disabled={!podeEnviar} onClick={enviar}>
                  {visitante ? 'Enviar reporte' : 'Registar anomalia'}
                </button>
              </div>
            </>
          )}

          {etapa === 'detalhe' && acao === 'manutencao' && (
            <>
              {equip && <EqCard equip={equip} />}
              <h1 className="display">Confirmar manutenção</h1>
              <dl className="facts">
                <div><dt>Registo</dt><dd>{(equip ? tipos[equip.tipo].natureza : natureza) === 'tecnica' ? 'RS4' : 'RS5'}</dd></div>
                <div><dt>Edifício</dt><dd>{edificio.nome}</dd></div>
                <div><dt>Empresa</dt><dd>{edificio.empresaManutencao.nome}</dd></div>
                <div><dt>Data</dt><dd>{formatarData(HOJE)}</dd></div>
                <div><dt>Próxima</dt><dd>{formatarData(somarMeses(HOJE, meses))}</dd></div>
              </dl>
              <Foto foto={foto} onChange={escolherFoto} rotulo="Foto da folha de serviço" />
              {!foto && (
                <p className="muted small">Sem a folha, a manutenção fica registada mas não fecha pendências em aberto.</p>
              )}
              <div className="pinned">
                <button type="button" className="cta" onClick={enviar}>
                  Confirmar manutenção
                </button>
              </div>
            </>
          )}

          {etapa === 'feito' && resultado && (
            <Feito
              r={resultado}
              visitante={visitante}
              podeContinuar={!visitante && origem === 'scanner'}
              onOutro={nav.pop}
              onFim={nav.popToRoot}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Escolha({ titulo, texto, onClick }) {
  return (
    <motion.button type="button" className="choice" whileTap={{ scale: 0.98 }} onClick={onClick}>
      <span>
        <span className="choice-title">{titulo}</span>
        <span className="muted">{texto}</span>
      </span>
      <ChevronRight size={22} strokeWidth={1.8} />
    </motion.button>
  )
}

function Foto({ foto, onChange, rotulo }) {
  return (
    <label className="photo-row">
      <input type="file" accept="image/*" capture="environment" hidden onChange={onChange} />
      {foto ? <img src={foto} alt="Foto anexada" /> : <ImagePlus size={22} strokeWidth={1.8} />}
      <span>{foto ? 'Foto anexada · trocar' : rotulo}</span>
    </label>
  )
}

function Feito({ r, visitante, podeContinuar, onOutro, onFim }) {
  const titulo = r.offline ? 'Guardado no telemóvel' : r.aConfirmar ? 'Reporte enviado' : 'Registo criado'
  const texto = r.offline
    ? 'Será enviado sozinho quando houver rede. Pode continuar a registar.'
    : visitante
      ? 'O responsável vai validar. Obrigado por avisar.'
      : r.rs === 'RS3' || r.rs === 'RS2'
        ? 'Pendência aberta e responsável avisado. Só fecha com foto do relatório.'
        : r.rs === 'RS7'
          ? 'Responsável, delegado e dono foram avisados.'
          : `Próxima manutenção em ${formatarData(r.proxima)}.`

  return (
    <div className="feito">
      <motion.svg viewBox="0 0 64 64" width="72" height="72" aria-hidden>
        <motion.circle cx="32" cy="32" r="28" fill="none" stroke="var(--grafite)" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
        <motion.path d="M20 33 29 42 45 24" fill="none" stroke="var(--grafite)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.3 }} />
      </motion.svg>
      <h1 className="display">{titulo}</h1>
      <p className="registo-num">{r.numero}</p>
      <p className="lead">{texto}</p>
      {r.extras.map((x) => (
        <p key={x} className="note">
          <Wrench size={18} /> {x}
        </p>
      ))}
      {r.semFolha && (
        <p className="note note-warn">
          <TriangleAlert size={18} /> Sem foto da folha de serviço.
        </p>
      )}
      <div className="pinned">
        <button type="button" className="cta" onClick={podeContinuar ? onOutro : onFim}>
          {podeContinuar ? 'Escanear seguinte' : 'Concluir'}
        </button>
        {podeContinuar && (
          <button type="button" className="text-btn" onClick={onFim}>
            Concluir
          </button>
        )}
      </div>
    </div>
  )
}

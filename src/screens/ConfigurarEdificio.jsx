import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Building2, Check, FileUp, Flame, Layers, MapPinned, Radar, ScanSearch, ShieldCheck } from 'lucide-react'
import SignalMark from '../components/SignalMark'
import ImportarMAP from '../components/ImportarMAP'
import { useMAP } from '../lib/map-store'
import { UTILIZACOES } from '../lib/map'
import { PROJETO, contagem, equipamentosDetectados } from '../data/apresentacao'
import { carregarEdificio } from '../lib/elementos-store'
import { instalarPlantas } from '../lib/plantas'
import { remapearItens } from '../lib/registros-store'
import { limparLogAlertas } from '../lib/alertas'
import { corDoTipo } from '../lib/cores'

/*
 * Primeiro acesso: a pessoa envia o projeto de SCI em PDF e o app "monta" o edifício.
 *
 * É uma apresentação: a análise é encenada (etapas com tempo), mas o resultado é real.
 * As plantas e as posições vêm do projeto P1045-SCI, extraídas antes por
 * scripts/extrair-apresentacao.py, e são gravadas no app como se tivessem sido detectadas agora.
 */

const PASSOS = [
  { id: 'ler', nome: 'Lendo o projeto', icone: FileUp },
  { id: 'pranchas', nome: 'Separando as pranchas', icone: Layers },
  { id: 'pisos', nome: 'Identificando os pisos', icone: Building2 },
  { id: 'detectar', nome: 'Detectando equipamentos', icone: ScanSearch },
  { id: 'posicionar', nome: 'Posicionando e agendando manutenções', icone: MapPinned },
]

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const COR_EXT = corDoTipo('Extintor')
const COR_DET = corDoTipo('Detector de fumaça')

async function contarPaginas(arquivo) {
  try {
    const { abrirPDF } = await import('../lib/pdf-leitura')
    const pdf = await Promise.race([abrirPDF(arquivo), esperar(6000).then(() => null)])
    return pdf?.numPages || null
  } catch {
    return null
  }
}

export default function ConfigurarEdificio({ onPronto, onPular }) {
  const [fase, setFase] = useState('envio') // envio | analise | pronto
  const [arquivo, setArquivo] = useState(null)
  const [passo, setPasso] = useState(0)
  const [notas, setNotas] = useState({})
  const [piso, setPiso] = useState(-1)
  const [varrido, setVarrido] = useState(0)
  const [mapa, setMapa] = useState(null)
  const input = useRef(null)
  const vivo = useRef(true)
  const map = useMAP()
  const [mapAberto, setMapAberto] = useState(false)
  // Liga de novo na montagem: no modo estrito do React o efeito roda, desmonta e roda outra vez
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  const total = contagem()

  async function varrer(i) {
    setPiso(i)
    setVarrido(0)
    const inicio = performance.now()
    const duracao = 1900
    await new Promise((ok) => {
      const quadro = (t) => {
        if (!vivo.current) return ok()
        const v = Math.min(1, (t - inicio) / duracao)
        setVarrido(v)
        if (v < 1) requestAnimationFrame(quadro)
        else ok()
      }
      requestAnimationFrame(quadro)
    })
    await esperar(350)
  }

  async function analisar(f) {
    const mb = (f.size / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
    setArquivo({ nome: f.name, mb })
    setFase('analise')

    setPasso(0)
    const [paginas] = await Promise.all([contarPaginas(f), esperar(1400)])
    if (!vivo.current) return
    setNotas((n) => ({ ...n, ler: `${f.name}, ${mb} MB` }))

    setPasso(1)
    await esperar(1300)
    setNotas((n) => ({
      ...n,
      pranchas: `${paginas || PROJETO.pranchas} ${(paginas || PROJETO.pranchas) === 1 ? 'prancha' : 'pranchas'}. Plantas de deteção e meios de 1ª intervenção nas págs. ${PROJETO.pranchasPlantas.join(', ')}.`,
    }))

    setPasso(2)
    await esperar(1100)
    setNotas((n) => ({ ...n, pisos: PROJETO.pisos.map((p) => p.andar).join(', ') }))

    setPasso(3)
    for (let i = 0; i < PROJETO.pisos.length; i++) {
      if (!vivo.current) return
      await varrer(i)
    }
    setNotas((n) => ({ ...n, detectar: `${total.extintores} extintores e ${total.detectores} detectores de fumo` }))

    setPasso(4)
    // Aqui o resultado é gravado de verdade: equipamentos, plantas, registros e alertas
    const novos = equipamentosDetectados()
    const m = carregarEdificio(
      novos,
      PROJETO.pisos.map((p) => p.andar),
    )
    remapearItens(m)
    limparLogAlertas()
    await Promise.all([instalarPlantas(PROJETO.pisos), esperar(1500)])
    if (!vivo.current) return
    setMapa(novos)
    setNotas((n) => ({ ...n, posicionar: `${novos.length} equipamentos na planta, manutenção anual agendada` }))
    setPasso(5)
    await esperar(700)
    setFase('pronto')
  }

  const p = piso >= 0 ? PROJETO.pisos[piso] : null
  // Contadores: pisos já varridos + o que o feixe já passou no piso atual
  const anteriores = PROJETO.pisos.slice(0, Math.max(0, piso))
  const achados = {
    ext: anteriores.reduce((n, x) => n + x.extintores.length, 0) + (p ? p.extintores.filter(([x]) => x <= varrido).length : 0),
    det: anteriores.reduce((n, x) => n + x.detectores.length, 0) + (p ? p.detectores.filter(([x]) => x <= varrido).length : 0),
  }
  const progresso = fase === 'pronto' ? 1 : (passo + (passo === 3 ? (piso + varrido) / PROJETO.pisos.length : 0)) / PASSOS.length

  return (
    <motion.div
      className="phase edificio"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.3 } }}
      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
    >
      <header className="ed-head">
        <SignalMark size={34} />
        <span className="display">Vigora</span>
      </header>

      <AnimatePresence mode="wait">
        {fase === 'envio' && (
          <motion.section key="envio" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <h1 className="display ed-titulo">Vamos montar o seu edifício</h1>
            <p className="ed-sub">Envie o projeto de segurança contra incêndio em PDF. O Vigora encontra as plantas, os pisos e os equipamentos, e já agenda as manutenções.</p>

            <input ref={input} type="file" accept="application/pdf" className="sr-only" aria-label="Projeto em PDF" onChange={(e) => e.target.files[0] && analisar(e.target.files[0])} />
            <motion.button type="button" className="ed-drop" whileTap={{ scale: 0.98 }} onClick={() => input.current.click()}>
              <motion.span className="ed-drop-ico" animate={{ y: [0, -6, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}>
                <FileUp size={34} />
              </motion.span>
              <strong>Enviar projeto (PDF)</strong>
              <span>Plantas de deteção, extinção e evacuação</span>
            </motion.button>

            <ul className="ed-lista">
              <li>
                <Layers size={16} /> Separa as pranchas e reconhece cada piso
              </li>
              <li>
                <Radar size={16} /> Encontra extintores e detectores nos desenhos
              </li>
              <li>
                <MapPinned size={16} /> Coloca cada equipamento no lugar certo da planta
              </li>
            </ul>

            <div className="ed-map">
              <span className="field-label">Tem também o MAP (Medidas de Autoproteção)?</span>
              {map && !mapAberto ? (
                <div className="ed-map-ok">
                  <Check size={16} strokeWidth={3} />
                  <span>
                    <strong>MAP importado</strong>
                    <span>{resumoMAP(map)}</span>
                  </span>
                  <button type="button" className="link-btn" onClick={() => setMapAberto(true)}>
                    Trocar
                  </button>
                </div>
              ) : (
                <ImportarMAP compacto onConcluido={() => setMapAberto(false)} />
              )}
            </div>

            <button type="button" className="link-btn" onClick={onPular}>
              Agora não, usar o edifício de exemplo
            </button>
          </motion.section>
        )}

        {fase === 'analise' && (
          <motion.section key="analise" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <h1 className="display ed-titulo">Analisando o projeto</h1>
            <p className="ed-sub ed-arquivo">{arquivo?.nome}</p>

            <div className="ed-barra" aria-hidden>
              <motion.span animate={{ scaleX: progresso }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
            </div>

            <div className="ed-palco">
              <AnimatePresence mode="wait">
                {p ? (
                  <motion.div key={p.andar} className="ed-planta" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }}>
                    <img src={p.imagem} alt={`Planta do ${p.andar}`} style={{ aspectRatio: `${p.largura} / ${p.altura}` }} />
                    <span className="ed-sombra" style={{ left: `${varrido * 100}%` }} />
                    <span className="ed-feixe" style={{ left: `${varrido * 100}%` }} />
                    {p.detectores.map(([x, y], k) =>
                      x <= varrido ? <span key={`d${k}`} className="ed-pin" style={{ left: `${x * 100}%`, top: `${y * 100}%`, '--cor': COR_DET }} /> : null,
                    )}
                    {p.extintores.map(([x, y], k) =>
                      x <= varrido ? <span key={`e${k}`} className="ed-pin ed-pin-ext" style={{ left: `${x * 100}%`, top: `${y * 100}%`, '--cor': COR_EXT }} /> : null,
                    )}
                    <span className="ed-piso">{p.andar}</span>
                  </motion.div>
                ) : (
                  <motion.div key="doc" className="ed-doc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="ed-folha"
                        animate={{ rotate: [-6 + i * 6, -3 + i * 4, -6 + i * 6], y: [0, -4, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="ed-contadores">
              <span>
                <i style={{ background: COR_EXT }} /> Extintores{' '}
                <strong>{achados.ext}</strong>
              </span>
              <span>
                <i style={{ background: COR_DET }} /> Detectores{' '}
                <strong>{achados.det}</strong>
              </span>
            </div>

            <ol className="ed-passos">
              {PASSOS.map((s, i) => {
                const Icone = s.icone
                const estado = i < passo ? 'feito' : i === passo ? 'agora' : 'depois'
                return (
                  <li key={s.id} className={`ed-passo ${estado}`}>
                    <span className="ed-passo-ico">
                      {estado === 'feito' ? (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }}>
                          <Check size={15} strokeWidth={3} />
                        </motion.span>
                      ) : estado === 'agora' ? (
                        <span className="spinner spinner-sm" />
                      ) : (
                        <Icone size={15} />
                      )}
                    </span>
                    <span className="ed-passo-texto">
                      <strong>{s.nome}</strong>
                      <AnimatePresence>
                        {notas[s.id] && (
                          <motion.span initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                            {notas[s.id]}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </li>
                )
              })}
            </ol>
          </motion.section>
        )}

        {fase === 'pronto' && (
          <motion.section key="pronto" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <motion.span className="ed-ok" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 16 }}>
              <Check size={34} strokeWidth={3} />
            </motion.span>
            <h1 className="display ed-titulo">Edifício pronto</h1>
            <p className="ed-sub">
              {PROJETO.titulo}. {PROJETO.cliente}.
              <br />
              {PROJETO.endereco}.
            </p>

            <div className="ed-numeros">
              {[
                [total.pisos, 'pisos com planta', Building2],
                [total.extintores, 'extintores', Flame],
                [total.detectores, 'detectores de fumo', Radar],
              ].map(([n, rotulo, Icone], i) => (
                <motion.div key={rotulo} className="ed-numero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
                  <Icone size={18} />
                  <strong className="display">{n}</strong>
                  <span>{rotulo}</span>
                </motion.div>
              ))}
            </div>

            {map && (
              <div className="ed-map-ok">
                <ShieldCheckIcon />
                <span>
                  <strong>Medidas de Autoproteção</strong>
                  <span>{resumoMAP(map)}</span>
                </span>
              </div>
            )}

            <p className="ed-sub ed-nota">
              Cada equipamento já está no lugar certo da planta, com a manutenção anual agendada e os avisos ligados. {mapa ? `${mapa.length} itens cadastrados.` : ''}
            </p>

            <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={onPronto}>
              Abrir o Vigora
            </motion.button>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

const ShieldCheckIcon = () => <ShieldCheck size={16} />

function resumoMAP(m) {
  return [
    m.estabelecimento,
    m.utilizacoes?.length ? m.utilizacoes.map((u) => `UT ${u} (${UTILIZACOES[u].toLowerCase()})`).join(', ') : '',
    m.categoria ? `${m.categoria} categoria de risco` : '',
    m.responsavel ? `RS: ${m.responsavel}` : '',
  ]
    .filter(Boolean)
    .join('. ')
}

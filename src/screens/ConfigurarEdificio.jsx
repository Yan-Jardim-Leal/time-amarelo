import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Building2, Check, ChevronLeft, ChevronRight, FileUp, Flame, Layers, MapPinned, PencilLine, Plus, Radar, ScanSearch, ShieldCheck, Wrench, X } from 'lucide-react'
import SignalMark from '../components/SignalMark'
import ImportarMAP from '../components/ImportarMAP'
import { mapAtual, salvarMAP, useMAP } from '../lib/map-store'
import { UTILIZACOES } from '../lib/map'
import { PROJETO, contagem, equipamentosDetectados } from '../data/apresentacao'
import { carregarEdificio, importarElementos } from '../lib/elementos-store'
import { instalarPlantas } from '../lib/plantas'
import { remapearItens } from '../lib/registros-store'
import { limparLogAlertas } from '../lib/alertas'
import { corDoTipo } from '../lib/cores'

/*
 * Primeiro acesso: a pessoa escolhe como montar o edifício.
 *  - À mão: nome, morada e pisos; os equipamentos entram depois, pelo cadastro.
 *  - MAP em PDF: o app lê edifícios, sistemas e equipamentos e a pessoa confere.
 *  - Pranchas (projeto de SCI em PDF): o app "monta" o edifício com as plantas.
 *
 * Sobre as pranchas:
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

export default function ConfigurarEdificio({ onPronto, onPular, primeiro = true }) {
  const [fase, setFase] = useState('escolha') // escolha | manual | map | analise | pronto
  const [resultado, setResultado] = useState(null) // o que a tela final mostra, conforme o caminho
  const [arquivo, setArquivo] = useState(null)
  const [passo, setPasso] = useState(0)
  const [notas, setNotas] = useState({})
  const [piso, setPiso] = useState(-1)
  const [varrido, setVarrido] = useState(0)
  const input = useRef(null)
  const vivo = useRef(true)
  const map = useMAP()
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
    setResultado({
      titulo: 'Edifício pronto',
      sub: `${PROJETO.titulo}. ${PROJETO.cliente}. ${PROJETO.endereco}.`,
      numeros: [
        [total.pisos, 'pisos com planta', Building2],
        [total.extintores, 'extintores', Flame],
        [total.detectores, 'detectores de fumo', Radar],
      ],
      nota: `Cada equipamento já está no lugar certo da planta, com a manutenção anual agendada e os avisos ligados. ${novos.length} itens cadastrados.`,
    })
    setNotas((n) => ({ ...n, posicionar: `${novos.length} equipamentos na planta, manutenção anual agendada` }))
    setPasso(5)
    await esperar(700)
    setFase('pronto')
  }

  function escolher(id) {
    if (id === 'pranchas') input.current.click()
    else setFase(id)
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
        {fase === 'escolha' && (
          <motion.section key="escolha" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <h1 className="display ed-titulo">{primeiro ? 'Vamos montar o seu edifício' : `Vamos montar ${mapAtual()?.estabelecimento || 'o novo edifício'}`}</h1>
            <p className="ed-sub">Escolha por onde começar. Dá para completar o resto depois, em Empresa e Equipamentos.</p>

            <input ref={input} type="file" accept="application/pdf" className="sr-only" aria-label="Pranchas do projeto em PDF" onChange={(e) => e.target.files[0] && analisar(e.target.files[0])} />
            <ul className="ed-opcoes">
              {[
                ['manual', PencilLine, 'Inserir os dados à mão', 'Nome, morada e pisos. Os equipamentos você cadastra depois, um a um.'],
                ['map', ShieldCheck, 'Importar o MAP (PDF)', 'Medidas de Autoproteção ou plano de emergência: edifícios, sistemas, equipamentos e contactos.'],
                ['pranchas', Layers, 'Enviar as pranchas (PDF)', 'Projeto de SCI: plantas dos pisos com cada equipamento no lugar.'],
              ].map(([id, Icone, titulo, desc], i) => (
                <motion.li key={id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06, type: 'spring', stiffness: 380, damping: 30 }}>
                  <motion.button type="button" className="ed-opcao" whileTap={{ scale: 0.98 }} onClick={() => escolher(id)}>
                    <span className="ed-opcao-ico">
                      <Icone size={22} />
                    </span>
                    <span className="ed-opcao-txt">
                      <strong>{titulo}</strong>
                      <span>{desc}</span>
                    </span>
                    <ChevronRight size={20} className="ed-opcao-chev" />
                  </motion.button>
                </motion.li>
              ))}
            </ul>

            <button type="button" className="link-btn" onClick={onPular}>
              {primeiro ? 'Agora não, usar o edifício de exemplo' : 'Agora não, começar com o edifício vazio'}
            </button>
          </motion.section>
        )}

        {fase === 'manual' && (
          <motion.section key="manual" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <button type="button" className="link-btn link-left ed-voltar" onClick={() => setFase('escolha')}>
              <ChevronLeft size={16} /> Outras opções
            </button>
            <h1 className="display ed-titulo">Dados do edifício</h1>
            <Manual
              onPronto={(r) => {
                setResultado(r)
                setFase('pronto')
              }}
            />
          </motion.section>
        )}

        {fase === 'map' && (
          <motion.section key="map" className="ed-corpo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <button type="button" className="link-btn link-left ed-voltar" onClick={() => setFase('escolha')}>
              <ChevronLeft size={16} /> Outras opções
            </button>
            <h1 className="display ed-titulo">Importar o MAP</h1>
            <p className="ed-sub">O Vigora lê o PDF e mostra o que encontrou. Nada entra no cadastro antes de você conferir.</p>
            <ImportarMAP
              substituir
              onConcluido={(v, { criados }) => {
                const equip = v.equipamentos.filter((g) => g.incluir && g.categoria === 'equipamento').reduce((n, g) => n + (Number(g.quantidade) || 0), 0)
                const sist = v.equipamentos.filter((g) => g.incluir && g.categoria === 'instalacao').length
                setResultado({
                  titulo: 'Edifício pronto',
                  sub: [v.estabelecimento, v.morada].filter(Boolean).join('. ') || v.arquivo,
                  numeros: [
                    [v.edificios.length || new Set(v.equipamentos.map((g) => g.edificio)).size, 'edifícios e blocos', Building2],
                    [equip, 'equipamentos', Flame],
                    [sist, 'sistemas', Wrench],
                  ],
                  nota: criados
                    ? `${criados} itens cadastrados a partir do MAP, com as operações de manutenção de cada tipo. Envie as plantas em Planta para posicioná-los.`
                    : 'Dados do MAP salvos. Os equipamentos entram pelo cadastro.',
                })
                setFase('pronto')
              }}
            />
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
            <h1 className="display ed-titulo">{resultado?.titulo || 'Edifício pronto'}</h1>
            {resultado?.sub && <p className="ed-sub">{resultado.sub}</p>}

            {resultado?.numeros && (
              <div className="ed-numeros">
                {resultado.numeros.map(([n, rotulo, Icone], i) => (
                  <motion.div key={rotulo} className="ed-numero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
                    <Icone size={18} />
                    <strong className="display">{n}</strong>
                    <span>{rotulo}</span>
                  </motion.div>
                ))}
              </div>
            )}

            {map && (
              <div className="ed-map-ok">
                <ShieldCheckIcon />
                <span>
                  <strong>{map.arquivo ? 'Medidas de Autoproteção' : 'Dados do edifício'}</strong>
                  <span>{resumoMAP(map)}</span>
                </span>
              </div>
            )}

            {resultado?.nota && <p className="ed-sub ed-nota">{resultado.nota}</p>}

            <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={() => onPronto(resultado?.abrir)}>
              {resultado?.botao || 'Abrir o Vigora'}
            </motion.button>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

const ShieldCheckIcon = () => <ShieldCheck size={16} />

/* ---------- Inserção manual ---------- */

const PISOS_SUGERIDOS = ['Cave', 'Rés-do-chão', '1.º andar', '2.º andar', '3.º andar']

function Manual({ onPronto }) {
  // Num edifício novo (Edifícios > Adicionar), o nome já vem preenchido
  const [v, setV] = useState(() => ({ estabelecimento: mapAtual()?.estabelecimento || '', morada: mapAtual()?.morada || '', efetivo: mapAtual()?.efetivo || '' }))
  const [pisos, setPisos] = useState(['Rés-do-chão'])
  const [novoPiso, setNovoPiso] = useState('')
  const [vazio, setVazio] = useState(true)
  const [erro, setErro] = useState(false)

  function adicionarPiso(nome) {
    const n = nome.trim()
    if (n && !pisos.some((p) => p.toLowerCase() === n.toLowerCase())) setPisos([...pisos, n])
    setNovoPiso('')
  }

  function concluir() {
    if (!v.estabelecimento.trim() || !pisos.length) return setErro(true)
    salvarMAP({
      estabelecimento: v.estabelecimento.trim(),
      morada: v.morada.trim(),
      efetivo: v.efetivo,
      pisos: String(pisos.length),
      andares: pisos,
      edificios: [{ nome: v.estabelecimento.trim(), pisos: pisos.length }],
      utilizacoes: [],
      medidas: [],
      contactos: [],
      equipa: [],
      manual: true,
    })
    // Começar do zero tira o edifício de exemplo; os registros de exemplo ficam como histórico
    if (vazio) importarElementos([], { substituir: true })
    limparLogAlertas()
    onPronto({
      titulo: 'Edifício criado',
      sub: [v.estabelecimento.trim(), v.morada.trim()].filter(Boolean).join('. '),
      numeros: [[pisos.length, pisos.length === 1 ? 'piso' : 'pisos', Building2]],
      nota: vazio
        ? 'Agora cadastre os equipamentos e as instalações: cada um recebe as operações de manutenção do seu tipo.'
        : 'Os equipamentos de exemplo continuam no cadastro. Edite ou apague em Equipamentos.',
      abrir: 'equipamentos',
      botao: 'Cadastrar os equipamentos',
    })
  }

  const campo = (k, rotulo, extra = {}) => (
    <div className={erro && extra.obrigatorio && !v[k].trim() ? 'field field-erro' : 'field'}>
      <label htmlFor={`ed-${k}`}>
        {rotulo}
        {extra.obrigatorio && <span className="req"> (obrigatório)</span>}
      </label>
      <input id={`ed-${k}`} className="input" value={v[k]} placeholder={extra.placeholder} type={extra.tipo || 'text'} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
    </div>
  )

  return (
    <div className="ed-manual">
      {campo('estabelecimento', 'Nome do edifício ou estabelecimento', { obrigatorio: true, placeholder: 'Ex.: Escola Básica de Fátima' })}
      {campo('morada', 'Morada', { placeholder: 'Rua, número, localidade' })}
      {campo('efetivo', 'Efetivo (pessoas no edifício)', { tipo: 'number', placeholder: 'Ex.: 250' })}

      <fieldset className={erro && !pisos.length ? 'field field-erro' : 'field'}>
        <legend className="field-label">Pisos</legend>
        <div className="chips">
          {pisos.map((p) => (
            <span key={p} className="chip chip-on ed-piso-chip">
              {p}
              <button type="button" aria-label={`Tirar ${p}`} onClick={() => setPisos(pisos.filter((x) => x !== p))}>
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
        <div className="chips">
          {PISOS_SUGERIDOS.filter((p) => !pisos.includes(p)).map((p) => (
            <button key={p} type="button" className="chip" onClick={() => adicionarPiso(p)}>
              <Plus size={14} /> {p}
            </button>
          ))}
        </div>
        <div className="ed-piso-novo">
          <input
            className="input"
            aria-label="Outro piso"
            placeholder="Outro piso (ex.: Sobreloja)"
            value={novoPiso}
            onChange={(e) => setNovoPiso(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && adicionarPiso(novoPiso)}
          />
          <button type="button" className="chip" disabled={!novoPiso.trim()} onClick={() => adicionarPiso(novoPiso)}>
            Adicionar
          </button>
        </div>
      </fieldset>

      <label className="toggle">
        <input type="checkbox" checked={vazio} onChange={(e) => setVazio(e.target.checked)} />
        <span>
          <strong>Começar com o cadastro vazio</strong>
          <span>Tira os equipamentos de exemplo. Desmarque para explorar o app com eles.</span>
        </span>
      </label>

      {erro && <p className="form-error">Preencha o nome e ao menos um piso.</p>}
      <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={concluir}>
        Criar o edifício
      </motion.button>
    </div>
  )
}

function resumoMAP(m) {
  return [
    m.estabelecimento,
    m.manual && m.andares?.length ? `Pisos: ${m.andares.join(', ')}` : '',
    m.utilizacoes?.length ? m.utilizacoes.map((u) => `UT ${u} (${UTILIZACOES[u].toLowerCase()})`).join(', ') : '',
    m.categoria ? `${m.categoria} categoria de risco` : '',
    m.responsavel ? `RS: ${m.responsavel}` : '',
  ]
    .filter(Boolean)
    .join('. ')
}

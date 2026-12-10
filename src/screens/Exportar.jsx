import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download, FileArchive, FileSpreadsheet, FileText, Share2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import { useToast } from '../components/Toast'
import { useRegistros } from '../lib/registros-store'
import { agrupar, baixar, compartilhar, descreverFiltros, filtrar, gerarPDF, gerarXLSX, gerarZipDocumentos, nomeArquivo, podeCompartilhar, TODOS_RS } from '../lib/exportar'
import { textoCelula } from '../lib/exportar-colunas'
import { RS, rotuloRS } from '../data/registros'

const PERIODOS = [
  { id: '30d', nome: '30 dias', dias: 30 },
  { id: '10m', nome: '10 meses', meses: 10 },
  { id: '1a', nome: '1 ano', meses: 12 },
  { id: '10a', nome: '10 anos', meses: 120 },
  { id: 'tudo', nome: 'Tudo' },
  { id: 'datas', nome: 'Escolher datas' },
]

const iso = (d) => d.toISOString().slice(0, 10)

function inicioDoPeriodo(p) {
  const d = new Date()
  if (p.dias) d.setDate(d.getDate() - p.dias)
  else if (p.meses) d.setMonth(d.getMonth() - p.meses)
  else return ''
  return iso(d)
}

export default function Exportar() {
  const toast = useToast()
  const todos = useRegistros()
  const [periodo, setPeriodo] = useState('10a')
  const [datas, setDatas] = useState({ de: '', ate: '' })
  const [rs, setRs] = useState([])
  const [situacao, setSituacao] = useState('todos')
  const [movs, setMovs] = useState(false)
  const [formato, setFormato] = useState('xlsx')
  const [gerando, setGerando] = useState('')
  const [progresso, setProgresso] = useState(null)

  const p = PERIODOS.find((x) => x.id === periodo)
  const filtros = useMemo(
    () => ({
      de: periodo === 'datas' ? datas.de : inicioDoPeriodo(p),
      ate: periodo === 'datas' ? datas.ate : '',
      rs,
      situacao,
    }),
    [periodo, datas, p, rs, situacao],
  )
  const noPeriodo = filtrar(todos, { ...filtros, rs: [] })
  const selecionados = filtrar(todos, filtros)
  const grupos = agrupar(selecionados)
  const desc = descreverFiltros(filtros)

  function alternarRS(x) {
    setRs((s) => (s.includes(x) ? s.filter((y) => y !== x) : [...s, x]))
  }

  async function gerar(acao) {
    setGerando(acao)
    try {
      const opcoes = { movimentacoes: movs }
      const blob =
        formato === 'pdf'
          ? await gerarPDF(selecionados, filtros, opcoes)
          : formato === 'docs'
            ? await gerarZipDocumentos(selecionados, filtros, { ...opcoes, onProgresso: (a, b) => setProgresso([a, b]) })
            : await gerarXLSX(selecionados, filtros, opcoes)
      const nome = nomeArquivo(filtros, formato === 'docs' ? 'zip' : formato)
      if (acao === 'compartilhar') {
        const ok = await compartilhar(blob, nome, `Registros de segurança (${desc.periodo})`)
        if (!ok) {
          baixar(blob, nome)
          toast('Este navegador não compartilha arquivos. O arquivo foi baixado.', 'erro')
        }
      } else {
        baixar(blob, nome)
        toast(`${nome} baixado.`)
      }
    } catch {
      toast('Não foi possível gerar o arquivo. Tente de novo.', 'erro')
    } finally {
      setGerando('')
      setProgresso(null)
    }
  }

  const tipoArquivo = { pdf: 'application/pdf', docs: 'application/zip', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }[formato]
  const compartilhavel = podeCompartilhar(new Blob(['x'], { type: tipoArquivo }), `teste.${formato === 'docs' ? 'zip' : formato}`)

  return (
    <div className="screen exportar">
      <TopBar title="Exportar registros" />
      <div className="exp-inner">
        <section className="panel">
          <h3 className="section-title">Período</h3>
          <div className="chips">
            {PERIODOS.map((x) => (
              <button key={x.id} type="button" className={periodo === x.id ? 'chip chip-on' : 'chip'} aria-pressed={periodo === x.id} onClick={() => setPeriodo(x.id)}>
                {x.nome}
              </button>
            ))}
          </div>
          <AnimatePresence initial={false}>
            {periodo === 'datas' && (
              <motion.div className="collapse" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <div className="pad-grid exp-datas">
                  <div className="field">
                    <label htmlFor="exp-de">De</label>
                    <input id="exp-de" className="input" type="date" value={datas.de} max={datas.ate || undefined} onChange={(e) => setDatas((d) => ({ ...d, de: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label htmlFor="exp-ate">Até</label>
                    <input id="exp-ate" className="input" type="date" value={datas.ate} min={datas.de || undefined} onChange={(e) => setDatas((d) => ({ ...d, ate: e.target.value }))} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="panel-muted">{desc.periodo}</p>
        </section>

        <section className="panel">
          <div className="exp-row">
            <h3 className="section-title">Registros</h3>
            <button type="button" className="link-btn" onClick={() => setRs([])}>
              {rs.length ? 'Marcar todos' : 'Todos marcados'}
            </button>
          </div>
          <div className="rs-grid">
            {TODOS_RS.map((x) => {
              const n = noPeriodo.filter((r) => r.rs === x).length
              const on = !rs.length || rs.includes(x)
              return (
                <motion.button
                  key={x}
                  type="button"
                  className={`rs-pick${on ? ' rs-pick-on' : ''}${n ? '' : ' rs-vazio'}`}
                  aria-pressed={on}
                  title={RS[x].titulo}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => (rs.length ? alternarRS(x) : setRs([x]))}
                >
                  <strong>{rotuloRS(x)}</strong>
                  <span>{n}</span>
                </motion.button>
              )
            })}
          </div>
          <p className="panel-muted">{rs.length ? 'Toque para marcar ou desmarcar.' : 'Toque num RS para exportar só ele.'}</p>
        </section>

        <section className="panel">
          <h3 className="section-title">Situação</h3>
          <div className="segmented segmented-inline segmented-3" role="tablist">
            {[
              ['todos', 'Todos'],
              ['pendentes', 'Pendentes'],
              ['finalizados', 'Finalizados'],
            ].map(([id, nome]) => (
              <button key={id} type="button" role="tab" aria-selected={situacao === id} className="seg-btn" onClick={() => setSituacao(id)}>
                {situacao === id && <motion.span layoutId="exp-sit" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
                <span className="seg-label">{nome}</span>
              </button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={movs} onChange={(e) => setMovs(e.target.checked)} />
            <span>
              <strong>Incluir o histórico de movimentações</strong>
              <span>Quem criou, concluiu etapas e rubricou cada documento.</span>
            </span>
          </label>
        </section>

        <section className="panel exp-resumo">
          <motion.p key={selecionados.length} className="display exp-total" initial={{ scale: 0.9, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }}>
            {selecionados.length} {selecionados.length === 1 ? 'registro' : 'registros'}
          </motion.p>
          <p className="panel-muted">
            {grupos.length ? `Em ${grupos.length} ${grupos.length === 1 ? 'tabela' : 'tabelas'}: ${grupos.map((g) => rotuloRS(g.rs)).join(', ')}.` : 'Nenhum registro com esses filtros.'}{' '}
            Cada RS vira uma tabela; cada registro, uma linha.
          </p>
          {grupos.map((g) => (
            <details key={g.rs} className="exp-previa">
              <summary>
                <span className="rs-badge">{rotuloRS(g.rs)}</span> {RS[g.rs].titulo} <span className="seg-count">{g.registros.length}</span>
              </summary>
              <div className="exp-tabela">
                <table>
                  <thead>
                    <tr>
                      {g.colunas.map((c) => (
                        <th key={c.titulo}>{c.titulo}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {g.registros.slice(0, 5).map((r) => (
                      <tr key={r.codigo}>
                        {g.colunas.map((c) => (
                          <td key={c.titulo}>{textoCelula(c, c.valor(r))}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {g.registros.length > 5 && <p className="panel-muted">E mais {g.registros.length - 5} no arquivo.</p>}
            </details>
          ))}
        </section>

        <section className="panel">
          <h3 className="section-title">Formato</h3>
          <div className="fmt-grid" role="radiogroup" aria-label="Formato">
            {[
              ['xlsx', 'Planilha XLSX', 'Uma aba por RS, com filtros nas colunas', FileSpreadsheet],
              ['pdf', 'Relatório PDF', 'Relatório formal com uma tabela por RS, as rubricas e o anexo com as fotos de cada registro', FileText],
              ['docs', 'Documentos dos registros (ZIP)', 'Um PDF completo por registro, com rubricas, fotos e espaços de assinatura, os anexos originais e a planilha', FileArchive],
            ].map(([id, nome, desc2, Icone]) => (
              <motion.button
                key={id}
                type="button"
                role="radio"
                aria-checked={formato === id}
                className={`fmt${formato === id ? ' fmt-on' : ''}${id === 'docs' ? ' fmt-largo' : ''}`}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setFormato(id)
                  // Documentos completos interessam sobretudo dos registros já finalizados
                  if (id === 'docs' && situacao === 'todos') setSituacao('finalizados')
                }}
              >
                <Icone size={26} />
                <strong>{nome}</strong>
                <span>{desc2}</span>
              </motion.button>
            ))}
          </div>
        </section>

        {!compartilhavel && <p className="panel-muted exp-nota">Neste navegador, compartilhar baixa o arquivo. No celular, abre o menu do sistema (WhatsApp, e-mail, Drive).</p>}

        <div className="quiz-footer exp-footer">
          <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} disabled={!selecionados.length || !!gerando} onClick={() => gerar('baixar')}>
            {gerando === 'baixar' ? <span className="spinner" /> : <Download size={18} />}{' '}
            {progresso ? `Gerando ${progresso[0]} de ${progresso[1]}` : `Baixar ${formato === 'docs' ? 'ZIP' : formato.toUpperCase()}`}
          </motion.button>
          <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} disabled={!selecionados.length || !!gerando} onClick={() => gerar('compartilhar')}>
            {gerando === 'compartilhar' ? <span className="spinner" /> : <Share2 size={18} />} Compartilhar
          </motion.button>
        </div>
      </div>
    </div>
  )
}

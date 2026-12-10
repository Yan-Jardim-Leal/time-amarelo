import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, FileUp, Sparkles } from 'lucide-react'
import TopBar from '../components/TopBar'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { andaresDe, salvarVarios, todosElementos, useElementos } from '../lib/elementos-store'
import { linhasDoPDF } from '../lib/pdf-leitura'
import { interpretarQuantitativo, quantitativoPorTipo } from '../lib/quantitativo'

const PERIODICIDADE = { Extintor: 12, Hidrante: 6, 'Iluminação de emergência': 6, 'Detector de fumaça': 6 }

export default function ImportarQuantitativo() {
  const nav = useNav()
  const toast = useToast()
  const todos = useElementos()
  const input = useRef(null)
  const [estado, setEstado] = useState('inicio') // inicio | lendo | revisao
  const [arquivo, setArquivo] = useState('')
  const [linhas, setLinhas] = useState([])
  const [itens, setItens] = useState([])
  const [marcados, setMarcados] = useState(new Set())
  const [padrao, setPadrao] = useState({ andar: '', local: '' })

  const andares = andaresDe(todos)
  const locais = [...new Set(todos.map((e) => e.local))].sort()

  async function ler(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    setArquivo(f.name)
    setEstado('lendo')
    try {
      const r = await linhasDoPDF(f)
      const achados = interpretarQuantitativo(r.linhas, todosElementos())
      setLinhas(r.linhas)
      setItens(achados)
      // Já cadastrados começam desmarcados: marcar atualiza o cadastro
      setMarcados(new Set(achados.filter((i) => !i.existe).map((i) => i.id)))
      setEstado('revisao')
    } catch {
      setEstado('inicio')
      toast('Não consegui ler esse PDF.', 'erro')
    }
  }

  function mudar(id, campo, valor) {
    setItens((lista) => lista.map((i) => (i.id === id ? { ...i, [campo]: valor } : i)))
  }

  function aplicarPadrao() {
    setItens((lista) => lista.map((i) => ({ ...i, andar: i.andar || padrao.andar, local: i.local || padrao.local })))
  }

  const escolhidos = itens.filter((i) => marcados.has(i.id))
  const incompletos = escolhidos.filter((i) => !i.andar.trim() || !i.local.trim())

  function importar() {
    salvarVarios(
      escolhidos.map((i) => {
        const atual = todos.find((e) => e.id === i.id)
        return {
          ...(atual || {
            categoria: 'equipamento',
            posicao: '',
            ultimaInspecao: '',
            proximaManutencao: '',
            periodicidade: PERIODICIDADE[i.tipo] || 12,
            responsaveis: [],
            alertas: null,
            planta: null,
          }),
          id: i.id,
          tipo: i.tipo,
          detalhe: i.detalhe,
          andar: i.andar.trim(),
          local: i.local.trim(),
          ...(atual && atual.andar !== i.andar.trim() ? { planta: null } : {}),
        }
      }),
    )
    toast(`${escolhidos.length} ${escolhidos.length === 1 ? 'item cadastrado' : 'itens cadastrados'} a partir do PDF.`)
    nav.pop()
  }

  return (
    <div className="screen importar">
      <TopBar title="Importar quantitativo" />
      <div className="importar-inner">
        <input ref={input} type="file" accept="application/pdf" className="sr-only" onChange={ler} aria-label="PDF do quantitativo" />

        {estado !== 'revisao' && (
          <section className="panel importar-intro">
            <Sparkles size={28} />
            <h2 className="display etapa-title">Leia os equipamentos de um PDF</h2>
            <p className="panel-muted">
              Envie o quantitativo do projeto. O app reconhece linhas com código (EX-014) ou com tipo e quantidade (Extintor PQS 6 kg, 4 un.) e mostra tudo para você conferir
              antes de cadastrar.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => input.current.click()} disabled={estado === 'lendo'}>
              {estado === 'lendo' ? <span className="spinner" /> : <FileUp size={18} />} {estado === 'lendo' ? 'Lendo o PDF' : 'Escolher PDF'}
            </button>
          </section>
        )}

        {estado === 'revisao' && (
          <>
            <section className="panel">
              <p className="panel-muted">{arquivo}</p>
              <h2 className="display etapa-title">
                {itens.length ? `${itens.length} ${itens.length === 1 ? 'item encontrado' : 'itens encontrados'}` : 'Nenhum equipamento encontrado'}
              </h2>
              {itens.length === 0 && (
                <p className="panel-muted">O PDF precisa ter texto selecionável. Se for um documento escaneado, digite os itens em Equipamentos.</p>
              )}
              {itens.length > 0 && (
                <ul className="quant">
                  {quantitativoPorTipo(itens).map(([tipo, n]) => (
                    <li key={tipo}>
                      <strong>{n}</strong> {tipo}
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="link-btn link-left" onClick={() => input.current.click()}>
                Escolher outro PDF
              </button>
            </section>

            {itens.length > 0 && (
              <section className="panel">
                <h3 className="section-title">Para os itens sem andar ou local</h3>
                <div className="pad-grid">
                  <input className="input" list="imp-andares" placeholder="Andar" aria-label="Andar padrão" value={padrao.andar} onChange={(e) => setPadrao((p) => ({ ...p, andar: e.target.value }))} />
                  <input className="input" list="imp-locais" placeholder="Local" aria-label="Local padrão" value={padrao.local} onChange={(e) => setPadrao((p) => ({ ...p, local: e.target.value }))} />
                </div>
                <button type="button" className="chip" onClick={aplicarPadrao} disabled={!padrao.andar && !padrao.local}>
                  Preencher os vazios
                </button>
              </section>
            )}

            <datalist id="imp-andares">
              {andares.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            <datalist id="imp-locais">
              {locais.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>

            <ul className="imp-list">
              <AnimatePresence initial={false}>
                {itens.map((i, n) => {
                  const on = marcados.has(i.id)
                  const falta = on && (!i.andar.trim() || !i.local.trim())
                  return (
                    <motion.li
                      key={i.id}
                      className={`imp-item${on ? ' imp-on' : ''}${falta ? ' imp-falta' : ''}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(n, 10) * 0.03 }}
                    >
                      <button
                        type="button"
                        className="imp-check"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`Importar ${i.id}`}
                        onClick={() =>
                          setMarcados((s) => {
                            const novo = new Set(s)
                            if (novo.has(i.id)) novo.delete(i.id)
                            else novo.add(i.id)
                            return novo
                          })
                        }
                      >
                        <span className="pick-box">{on && <Check size={16} strokeWidth={3} />}</span>
                      </button>
                      <div className="imp-body">
                        <div className="imp-head">
                          <strong>{i.id}</strong>
                          <span className="pick-type">{i.tipo}</span>
                          {i.existe && <span className="stage-pill">já cadastrado{on ? ', vai atualizar' : ''}</span>}
                          {i.gerado && <span className="stage-pill stage-fim">código novo</span>}
                        </div>
                        <input className="input input-sm" aria-label={`Descrição de ${i.id}`} value={i.detalhe} onChange={(e) => mudar(i.id, 'detalhe', e.target.value)} />
                        <div className="pad-grid">
                          <input className="input input-sm" list="imp-andares" placeholder="Andar" aria-label={`Andar de ${i.id}`} value={i.andar} onChange={(e) => mudar(i.id, 'andar', e.target.value)} />
                          <input className="input input-sm" list="imp-locais" placeholder="Local" aria-label={`Local de ${i.id}`} value={i.local} onChange={(e) => mudar(i.id, 'local', e.target.value)} />
                        </div>
                      </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>

            {linhas.length > 0 && (
              <details className="mov-box">
                <summary className="section-title">Texto lido do PDF ({linhas.length} linhas)</summary>
                <pre className="pdf-texto">{linhas.join('\n')}</pre>
              </details>
            )}

            {itens.length > 0 && (
              <div className="quiz-footer imp-footer">
                {incompletos.length > 0 && <p className="form-error">Falta andar ou local em {incompletos.length} {incompletos.length === 1 ? 'item marcado' : 'itens marcados'}.</p>}
                <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} disabled={!escolhidos.length || incompletos.length > 0} onClick={importar}>
                  {escolhidos.length ? `Cadastrar ${escolhidos.length} ${escolhidos.length === 1 ? 'item' : 'itens'}` : 'Marque os itens'}
                </motion.button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

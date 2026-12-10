import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Building2, Check, FileSearch, FileText, Phone, Plus, ShieldCheck, Trash2, Users, Wrench } from 'lucide-react'
import { lerMAP, MEDIDAS, UTILIZACOES } from '../lib/map'
import { salvarMAP } from '../lib/map-store'
import { elementosDoMAP } from '../lib/map-equipamentos'
import { importarElementos, salvarVarios } from '../lib/elementos-store'
import { remapearItens } from '../lib/registros-store'
import { limparLogAlertas } from '../lib/alertas'
import { corDoTipo } from '../lib/cores'
import { rotuloRS } from '../data/registros'

/*
 * Importação do MAP (Medidas de Autoproteção): lê o PDF, mostra o que encontrou e deixa
 * a pessoa corrigir antes de salvar. Usado no primeiro acesso e na tela Empresa.
 */

const ETAPAS = [
  'Lendo o texto do PDF',
  'Identificando o edifício e o enquadramento',
  'Encontrando a organização da segurança',
  'Lendo as tabelas de equipamento técnico',
  'Listando sistemas, contactos e medidas',
]
const PLURAL = { Extintor: 'extintores', 'Boca-de-incêndio': 'bocas-de-incêndio' }
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const CATEGORIAS = ['1.ª', '2.ª', '3.ª', '4.ª']
const PERIODOS = [
  [3, 'Trimestral'],
  [6, 'Semestral'],
  [12, 'Anual'],
  [24, 'A cada 2 anos'],
]

function paraValores(d) {
  const v = (c) => d[c]?.valor ?? ''
  return {
    arquivo: d.arquivo,
    paginas: d.paginas,
    estabelecimento: v('estabelecimento'),
    tipoEstabelecimento: v('tipoEstabelecimento'),
    horario: v('horario'),
    entidade: v('entidade'),
    morada: v('morada'),
    nif: v('nif'),
    responsavel: v('responsavel'),
    delegado: v('delegado'),
    pontoEncontro: v('pontoEncontro'),
    efetivo: v('efetivo'),
    area: v('area'),
    pisos: v('pisos'),
    data: v('data'),
    categoria: v('categoria'),
    utilizacoes: d.utilizacoes,
    simulacrosMeses: d.simulacros?.valor ?? '',
    medidas: d.medidas,
    contactos: d.contactos.map(({ nome, telefone }) => ({ nome, telefone })),
    equipa: d.equipa.map(({ funcao, nome }) => ({ funcao, nome })),
    edificios: d.edificios || [],
    equipamentos: d.equipamentos || [],
    ultimaManutencao: '',
  }
}

/**
 * `substituir`: no primeiro acesso, os equipamentos do MAP trocam o edifício de exemplo.
 * Fora dele (tela Empresa), entram junto com o cadastro que já existe.
 */
export default function ImportarMAP({ onConcluido, compacto = false, substituir = false }) {
  const input = useRef(null)
  const [estado, setEstado] = useState('escolher') // escolher | lendo | revisao
  const [etapa, setEtapa] = useState(0)
  const [lido, setLido] = useState(null)
  const [v, setV] = useState(null)
  const [erro, setErro] = useState('')

  async function ler(arquivo) {
    setErro('')
    setEstado('lendo')
    setEtapa(0)
    try {
      // A leitura é real; as pausas só deixam a pessoa acompanhar as etapas
      const [dados] = await Promise.all([lerMAP(arquivo), esperar(900)])
      for (let i = 1; i < ETAPAS.length; i++) {
        setEtapa(i)
        await esperar(650)
      }
      setEtapa(ETAPAS.length)
      await esperar(400)
      if (dados.resumo.vazio) {
        setErro('Esse PDF não tem texto para ler. Se for um documento escaneado, preencha os dados à mão.')
      }
      setLido(dados)
      setV(paraValores(dados))
      setEstado('revisao')
    } catch {
      setErro('Não consegui abrir esse PDF.')
      setEstado('escolher')
    }
  }

  const mudar = (k, valor) => setV((s) => ({ ...s, [k]: valor }))
  const origem = (k) => lido?.[k]?.origem

  const incluidos = v?.equipamentos.filter((g) => g.incluir) || []
  const totalItens = incluidos.reduce((n, g) => n + (g.categoria === 'equipamento' ? Number(g.quantidade) || 0 : 1), 0)

  function mudarGrupo(chave, campo, valor) {
    setV((s) => ({ ...s, equipamentos: s.equipamentos.map((g) => (g.chave === chave ? { ...g, [campo]: valor } : g)) }))
  }

  function salvar() {
    const { equipamentos, ultimaManutencao, ...dadosMAP } = v
    const grupos = equipamentos.map((g) => ({ ...g, quantidade: Math.max(0, Number(g.quantidade) || 0) }))
    const novos = elementosDoMAP(grupos, { ultimaManutencao })
    if (novos.length && substituir) {
      remapearItens(importarElementos(novos, { substituir: true }))
      limparLogAlertas()
    } else if (novos.length) {
      // Fora do primeiro acesso: o mesmo código atualiza o item (reenviar o MAP não duplica nada)
      salvarVarios(
        novos.map(({ ultimaInspecao, periodicidade, ...e }) => (ultimaManutencao ? { ...e, ultimaInspecao, periodicidade } : e)),
        'do MAP',
      )
    }
    salvarMAP({ ...dadosMAP, sistemas: incluidos.map((g) => ({ edificio: g.edificio, nome: g.nome, tipo: g.tipo, quantidade: g.quantidade })) })
    onConcluido?.(v, { criados: novos.length })
  }

  return (
    <div className={compacto ? 'map map-compacto' : 'map'}>
      <input ref={input} type="file" accept="application/pdf" className="sr-only" aria-label="MAP em PDF" onChange={(e) => e.target.files[0] && ler(e.target.files[0])} />

      <AnimatePresence mode="wait" initial={false}>
        {estado === 'escolher' && (
          <motion.div key="escolher" className="map-escolher" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <motion.button type="button" className="map-drop" whileTap={{ scale: 0.98 }} onClick={() => input.current.click()}>
              <span className="map-drop-ico">
                <ShieldCheck size={24} />
              </span>
              <span>
                <strong>Importar MAP (PDF)</strong>
                <span>Medidas de Autoproteção ou plano de emergência: edifícios, sistemas, equipamentos, contactos e simulacros</span>
              </span>
            </motion.button>
            {erro && <p className="form-error">{erro}</p>}
          </motion.div>
        )}

        {estado === 'lendo' && (
          <motion.div key="lendo" className="map-lendo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <motion.span className="map-lupa" animate={{ x: [-14, 14, -14], rotate: [-6, 6, -6] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
              <FileSearch size={30} />
            </motion.span>
            <ol className="ed-passos">
              {ETAPAS.map((nome, i) => {
                const st = i < etapa ? 'feito' : i === etapa ? 'agora' : 'depois'
                return (
                  <li key={nome} className={`ed-passo ${st}`}>
                    <span className="ed-passo-ico">{st === 'feito' ? <Check size={15} strokeWidth={3} /> : st === 'agora' ? <span className="spinner spinner-sm" /> : <FileText size={14} />}</span>
                    <span className="ed-passo-texto">
                      <strong>{nome}</strong>
                    </span>
                  </li>
                )
              })}
            </ol>
          </motion.div>
        )}

        {estado === 'revisao' && v && (
          <motion.div key="revisao" className="map-revisao" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="map-resumo">
              <strong>{v.arquivo}</strong>
              <span>
                {v.paginas} {v.paginas === 1 ? 'página' : 'páginas'}. Encontrei {lido.resumo.campos} dados, {lido.resumo.equipamentos} equipamentos e {lido.resumo.sistemas}{' '}
                {lido.resumo.sistemas === 1 ? 'sistema' : 'sistemas'}, {lido.resumo.contactos} contactos e {lido.resumo.medidas} medidas. Confira e corrija antes de salvar.
              </span>
              {erro && <span className="form-error">{erro}</span>}
            </div>

            <section className="panel">
              <h3 className="section-title">Identificação</h3>
              <Campo rotulo="Estabelecimento" valor={v.estabelecimento} onChange={(x) => mudar('estabelecimento', x)} origem={origem('estabelecimento')} />
              <Campo rotulo="Tipo de estabelecimento" valor={v.tipoEstabelecimento} onChange={(x) => mudar('tipoEstabelecimento', x)} origem={origem('tipoEstabelecimento')} />
              <Campo rotulo="Entidade exploradora" valor={v.entidade} onChange={(x) => mudar('entidade', x)} origem={origem('entidade')} />
              <Campo rotulo="Morada" valor={v.morada} onChange={(x) => mudar('morada', x)} origem={origem('morada')} />
              <Campo rotulo="NIF / NIPC" valor={v.nif} onChange={(x) => mudar('nif', x)} origem={origem('nif')} />
              <Campo rotulo="Horário de funcionamento" valor={v.horario} onChange={(x) => mudar('horario', x)} origem={origem('horario')} />
              {v.edificios.length > 0 && (
                <>
                  <span className="field-label">
                    <Building2 size={14} /> Edifícios e blocos
                  </span>
                  <div className="chips">
                    {v.edificios.map((e) => (
                      <span key={e.nome} className="chip chip-static">
                        {e.nome}
                        {e.pisos ? <span className="chip-n">{e.pisos} pisos</span> : null}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </section>

            {v.equipamentos.length > 0 && (
              <section className="panel">
                <h3 className="section-title">
                  <Wrench size={14} /> Sistemas e equipamentos
                </h3>
                <p className="panel-muted">Lidos das tabelas de equipamento técnico e dos meios de segurança descritos. Desmarque o que não quer cadastrar e corrija as quantidades.</p>
                {[...new Set(v.equipamentos.map((g) => g.edificio))].map((edificio) => (
                  <div key={edificio} className="map-edificio">
                    <span className="field-label">{edificio}</span>
                    <ul className="map-sistemas">
                      {v.equipamentos
                        .filter((g) => g.edificio === edificio)
                        .map((g) => (
                          <li key={g.chave} className={g.incluir ? 'map-sis' : 'map-sis map-sis-off'}>
                            <label className="map-sis-check">
                              <input type="checkbox" checked={g.incluir} onChange={(e) => mudarGrupo(g.chave, 'incluir', e.target.checked)} />
                              <span className="pin-dot pin-dot-static" style={{ '--cor': corDoTipo(g.tipo) }} aria-hidden />
                              <span className="map-sis-txt">
                                <strong>{g.categoria === 'equipamento' ? `${g.quantidade} ${Number(g.quantidade) === 1 ? g.nome.toLowerCase() : PLURAL[g.tipo] || g.nome.toLowerCase()}` : g.nome}</strong>
                                <span>
                                  {g.categoria === 'equipamento' && g.locais.length > 1
                                    ? g.locais.map((l) => `${l.local} (${l.n})`).join(', ')
                                    : /^vários locais/i.test(g.locais[0]?.local || '')
                                      ? g.detalhe
                                      : g.locais[0]?.local}
                                </span>
                                <span className="map-origem">{g.origem}</span>
                              </span>
                            </label>
                            {g.categoria === 'equipamento' && (
                              <input
                                className="input input-sm map-sis-n"
                                type="number"
                                min="0"
                                inputMode="numeric"
                                aria-label={`Quantidade de ${g.nome.toLowerCase()} em ${edificio}`}
                                value={g.quantidade}
                                onChange={(e) => mudarGrupo(g.chave, 'quantidade', e.target.value)}
                              />
                            )}
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
                <Campo rotulo="Última manutenção geral (opcional)" valor={v.ultimaManutencao} onChange={(x) => mudar('ultimaManutencao', x)} tipo="date" placeholder="" />
                <p className="panel-muted">Com a data, cada operação já começa a contar o prazo. Sem ela, os itens ficam sem data até a primeira manutenção ser registrada.</p>
                <p className="map-total">
                  <strong>{totalItens}</strong> {totalItens === 1 ? 'item entra' : 'itens entram'} no cadastro
                  {substituir ? ', no lugar do edifício de exemplo.' : '. Os que já existem com o mesmo código são atualizados.'}
                </p>
              </section>
            )}

            <section className="panel">
              <h3 className="section-title">Enquadramento</h3>
              <span className="field-label">Utilização-tipo</span>
              <div className="chips">
                {Object.keys(UTILIZACOES).map((ut) => {
                  const on = v.utilizacoes.includes(ut)
                  return (
                    <button
                      key={ut}
                      type="button"
                      className={on ? 'chip chip-on' : 'chip'}
                      aria-pressed={on}
                      title={UTILIZACOES[ut]}
                      onClick={() => mudar('utilizacoes', on ? v.utilizacoes.filter((x) => x !== ut) : [...v.utilizacoes, ut])}
                    >
                      UT {ut}
                    </button>
                  )
                })}
              </div>
              {v.utilizacoes.length > 0 && <p className="panel-muted">{v.utilizacoes.map((u) => `UT ${u}: ${UTILIZACOES[u]}`).join('. ')}.</p>}
              {lido.utilizacoesOrigem && <p className="map-origem">{lido.utilizacoesOrigem}</p>}
              <span className="field-label">Categoria de risco</span>
              <div className="chips">
                {CATEGORIAS.map((c) => (
                  <button key={c} type="button" className={v.categoria === c ? 'chip chip-on' : 'chip'} aria-pressed={v.categoria === c} onClick={() => mudar('categoria', c)}>
                    {c} categoria
                  </button>
                ))}
              </div>
              {origem('categoria') && <p className="map-origem">Encontrado: “{origem('categoria')}”</p>}
              <div className="pad-grid">
                <Campo rotulo="Efetivo" valor={v.efetivo} onChange={(x) => mudar('efetivo', x)} origem={origem('efetivo')} tipo="number" />
                <Campo rotulo="Pisos" valor={v.pisos} onChange={(x) => mudar('pisos', x)} origem={origem('pisos')} tipo="number" />
              </div>
            </section>

            <section className="panel">
              <h3 className="section-title">Organização da segurança</h3>
              <Campo rotulo="Responsável de segurança (RS)" valor={v.responsavel} onChange={(x) => mudar('responsavel', x)} origem={origem('responsavel')} />
              <Campo rotulo="Delegado de segurança (DS)" valor={v.delegado} onChange={(x) => mudar('delegado', x)} origem={origem('delegado')} />
              <Campo rotulo="Ponto de encontro" valor={v.pontoEncontro} onChange={(x) => mudar('pontoEncontro', x)} origem={origem('pontoEncontro')} />

              <span className="field-label">
                <Users size={14} /> Equipa de segurança
              </span>
              <Lista
                itens={v.equipa}
                campos={[
                  ['funcao', 'Função'],
                  ['nome', 'Nome'],
                ]}
                onChange={(l) => mudar('equipa', l)}
                novo={{ funcao: '', nome: '' }}
                vazio="Nenhuma pessoa encontrada."
              />
            </section>

            <section className="panel">
              <h3 className="section-title">
                <Phone size={14} /> Contactos de emergência
              </h3>
              <Lista
                itens={v.contactos}
                campos={[
                  ['nome', 'Entidade'],
                  ['telefone', 'Telefone'],
                ]}
                onChange={(l) => mudar('contactos', l)}
                novo={{ nome: '', telefone: '' }}
                vazio="Nenhum contacto encontrado."
              />
            </section>

            <section className="panel">
              <h3 className="section-title">Medidas de autoproteção</h3>
              <ul className="map-medidas">
                {MEDIDAS.map((m) => {
                  const on = v.medidas.includes(m.id)
                  return (
                    <li key={m.id}>
                      <label className="toggle">
                        <input type="checkbox" checked={on} onChange={() => mudar('medidas', on ? v.medidas.filter((x) => x !== m.id) : [...v.medidas, m.id])} />
                        <span>
                          <strong>{m.nome}</strong>
                          <span>{m.rs.length ? `Registros ligados: ${m.rs.map(rotuloRS).join(', ')}` : 'Sem registro específico'}</span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <span className="field-label">Periodicidade dos simulacros</span>
              <div className="chips">
                {PERIODOS.map(([meses, nome]) => (
                  <button key={meses} type="button" className={Number(v.simulacrosMeses) === meses ? 'chip chip-on' : 'chip'} onClick={() => mudar('simulacrosMeses', meses)}>
                    {nome}
                  </button>
                ))}
              </div>
              {lido.simulacros && <p className="map-origem">Encontrado: “{lido.simulacros.origem}”</p>}
            </section>

            <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={salvar}>
              <Check size={18} /> {totalItens ? `Salvar MAP e cadastrar ${totalItens} itens` : 'Salvar dados do MAP'}
            </motion.button>
            <button type="button" className="link-btn" onClick={() => input.current.click()}>
              Escolher outro PDF
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Campo({ rotulo, valor, onChange, origem, tipo = 'text', placeholder = 'Não encontrado no PDF' }) {
  return (
    <div className="field">
      <label>
        {rotulo}
        <input className={valor ? 'input' : 'input map-vazio'} type={tipo} value={valor} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      </label>
      {origem && <span className="map-origem">Encontrado: “{origem}”</span>}
    </div>
  )
}

function Lista({ itens, campos, onChange, novo, vazio }) {
  return (
    <div className="map-lista">
      {itens.length === 0 && <p className="panel-muted">{vazio}</p>}
      {itens.map((it, i) => (
        <div key={i} className="map-linha">
          {campos.map(([k, rot]) => (
            <input key={k} className="input input-sm" aria-label={rot} placeholder={rot} value={it[k]} onChange={(e) => onChange(itens.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
          ))}
          <button type="button" className="icon-btn" aria-label="Remover" onClick={() => onChange(itens.filter((_, j) => j !== i))}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button type="button" className="chip map-add" onClick={() => onChange([...itens, { ...novo }])}>
        <Plus size={14} /> Adicionar
      </button>
    </div>
  )
}

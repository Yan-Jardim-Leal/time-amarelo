import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { Download, MapPin, Plus, Printer, QrCode, Trash2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import BottomSheet from '../components/BottomSheet'
import ListaOperacoes from '../components/Operacoes'
import { useToast } from '../components/Toast'
import { AlertasEditor, PerfisChips, rotuloDias } from '../components/AlertasEditor'
import { useNav } from '../lib/navigation'
import {
  acharItem,
  andaresDe,
  novaOperacao,
  operacoesSugeridas,
  ordenarAndares,
  removerElemento,
  salvarElemento,
  somarMeses,
  useConfigAlertas,
  useElementos,
} from '../lib/elementos-store'
import { hoje } from '../data/registros'
import { baixarEtiquetas, imprimirEtiquetas, qrDataURL, conteudoQR } from '../lib/qr'
import { NOMES, PERIODOS, REFERENCIAS, operacoesDoTipo, periodo, rotuloPeriodo } from '../data/operacoes'
import { dataBR } from '../lib/formatar'
import { mapAtual } from '../lib/map-store'
import { usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'

export default function EquipamentoForm({ id, categoria = 'equipamento' }) {
  const { pode } = usePermissoes()
  const leitura = !pode('equipamentos')
  const nav = useNav()
  const toast = useToast()
  const todos = useElementos()
  const config = useConfigAlertas()
  const existente = id ? acharItem(id) : null
  const [v, setV] = useState(
    () =>
      existente || {
        id: '',
        categoria,
        tipo: '',
        detalhe: '',
        andar: '',
        local: '',
        posicao: '',
        operacoes: [],
        responsaveis: [],
        alertas: null,
        planta: null,
      },
  )
  // Num cadastro novo, as operações acompanham o tipo até a pessoa mexer nelas
  const [opsTocadas, setOpsTocadas] = useState(!!existente)
  const [editando, setEditando] = useState(null) // { op, novo }
  const [erros, setErros] = useState([])
  const [confirmar, setConfirmar] = useState(false)
  const [scope, animate] = useAnimate()

  const ehEquip = v.categoria === 'equipamento'
  const mesmos = todos.filter((e) => e.categoria === v.categoria)
  const tipos = [...new Set(mesmos.map((e) => e.tipo))].sort()
  // Os pisos informados no primeiro acesso (ou os edifícios do MAP) também viram sugestão
  const map = mapAtual()
  const andares = ordenarAndares([...andaresDe(todos), ...(map?.andares || []), ...(map?.edificios || []).map((e) => e.nome)])
  const locais = [...new Set(todos.filter((e) => !v.andar || e.andar === v.andar).map((e) => e.local))].sort()

  function mudar(campo, valor) {
    setV((s) => {
      const n = { ...s, [campo]: valor }
      if (campo === 'tipo' && !opsTocadas) n.operacoes = operacoesSugeridas(valor.trim(), hoje())
      return n
    })
    if (erros.includes(campo)) setErros((e) => e.filter((x) => x !== campo))
  }

  function salvar() {
    const codigo = v.id.trim().toUpperCase()
    const faltando = ['id', 'tipo', 'andar', 'local'].filter((k) => !String(v[k] || '').trim())
    const duplicado = codigo && codigo !== existente?.id && todos.some((e) => e.id.toUpperCase() === codigo)
    if (duplicado) faltando.push('id')
    setErros(faltando)
    if (faltando.length) {
      animate(scope.current, { x: [0, -10, 8, -5, 3, 0] }, { duration: 0.35 })
      toast(duplicado ? `Já existe um item com o código ${codigo}.` : 'Preencha os campos marcados.', 'erro')
      return
    }
    // Mudou de andar: a posição antiga na planta não vale mais
    const planta = existente && existente.andar !== v.andar ? null : v.planta
    salvarElemento({ ...v, id: codigo, tipo: v.tipo.trim(), local: v.local.trim(), andar: v.andar.trim(), planta }, existente?.id, { registrar: true })
    toast(existente ? `${codigo} atualizado.` : `${codigo} cadastrado.`)
    nav.pop()
  }

  function guardarOperacao(op) {
    setOpsTocadas(true)
    setV((s) => ({
      ...s,
      operacoes: s.operacoes.some((o) => o.id === op.id) ? s.operacoes.map((o) => (o.id === op.id ? op : o)) : [...s.operacoes, op],
    }))
    setEditando(null)
  }

  function removerOperacao(id) {
    setOpsTocadas(true)
    setV((s) => ({ ...s, operacoes: s.operacoes.filter((o) => o.id !== id) }))
    setEditando(null)
  }

  // Operações do catálogo para o tipo que ainda não estão na lista
  const sugeridas = operacoesDoTipo(v.tipo.trim()).filter(
    (o) => NOMES.includes(o.nome) && !v.operacoes.some((x) => x.nome.toLowerCase() === o.nome.toLowerCase()),
  )

  function excluir() {
    if (!confirmar) return setConfirmar(true)
    removerElemento(existente.id)
    toast(`${existente.id} excluído.`)
    nav.pop()
  }

  const campo = (k, rotulo, props = {}) => (
    <div className={erros.includes(k) ? 'field field-erro' : 'field'}>
      <label htmlFor={`eq-${k}`}>
        {rotulo}
        {props.obrigatorio && <span className="req"> (obrigatório)</span>}
      </label>
      <input
        id={`eq-${k}`}
        className="input"
        value={v[k] ?? ''}
        list={props.lista ? `eq-${k}-lista` : undefined}
        placeholder={props.placeholder}
        type={props.tipo || 'text'}
        onChange={(e) => mudar(k, e.target.value)}
      />
      {props.lista && (
        <datalist id={`eq-${k}-lista`}>
          {props.lista.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </div>
  )

  return (
    <div className="screen eq-form">
      <TopBar title={existente ? existente.id : ehEquip ? 'Novo equipamento' : 'Nova instalação'} />

      <div className="eq-form-inner" ref={scope}>
        <SoConsulta acao="equipamentos" texto="O seu cargo vê o cadastro, mas não o altera." />
        {/* Sem permissão, o formulário inteiro fica só de leitura */}
        <fieldset className="so-leitura" disabled={leitura}>
        {!existente && (
          <div className="segmented segmented-inline" role="tablist">
            {[
              ['equipamento', 'Equipamento'],
              ['instalacao', 'Instalação'],
            ].map(([c, nome]) => (
              <button key={c} type="button" role="tab" aria-selected={v.categoria === c} className="seg-btn" onClick={() => mudar('categoria', c)}>
                {v.categoria === c && <motion.span layoutId="eqf-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
                <span className="seg-label">{nome}</span>
              </button>
            ))}
          </div>
        )}

        <section className="panel">
          <h3 className="section-title">Identificação</h3>
          {campo('id', 'Código', { obrigatorio: true, placeholder: ehEquip ? 'Ex.: EX-060' : 'Ex.: IN-SPK3' })}
          {campo('tipo', 'Tipo', { obrigatorio: true, lista: tipos, placeholder: ehEquip ? 'Ex.: Extintor' : 'Ex.: Hidráulica' })}
          {campo('detalhe', 'Descrição', { placeholder: ehEquip ? 'Ex.: Pó químico ABC, 6 kg' : 'Ex.: Sprinklers do galpão 3' })}
        </section>

        {existente && <EtiquetaQR el={existente} />}

        <section className="panel">
          <h3 className="section-title">Onde fica</h3>
          {campo('andar', 'Andar', { obrigatorio: true, lista: andares, placeholder: 'Ex.: Térreo' })}
          {campo('local', 'Local', { obrigatorio: true, lista: locais, placeholder: 'Ex.: Galpão 2' })}
          {campo('posicao', 'Posição', { placeholder: 'Ex.: coluna C4' })}
          {existente && (
            <button type="button" className="btn btn-ghost" onClick={() => nav.push('planta', { andar: existente.andar, colocar: existente.id })}>
              <MapPin size={18} /> {existente.planta ? 'Mudar posição na planta' : 'Marcar na planta'}
            </button>
          )}
        </section>

        <section className="panel">
          <h3 className="section-title">Operações de manutenção</h3>
          <p className="panel-muted">Cada operação tem o próprio ciclo. A próxima data conta a partir da última vez que foi feita.</p>
          <ListaOperacoes operacoes={v.operacoes} onEditar={(op) => setEditando({ op, novo: false })} />
          {sugeridas.length > 0 && (
            <div className="ops-sugestoes">
              <span className="field-label">Sugeridas para {v.tipo.trim().toLowerCase()}</span>
              <div className="chips">
                {sugeridas.map((o) => (
                  <button
                    key={o.nome}
                    type="button"
                    className="chip"
                    onClick={() => guardarOperacao(novaOperacao({ ...o, ultima: hoje() }))}
                  >
                    <Plus size={14} /> {o.nome}, {periodo(o.periodicidade)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" className="btn btn-ghost" onClick={() => setEditando({ op: novaOperacao({ ultima: hoje() }), novo: true })}>
            <Plus size={18} /> Nova operação
          </button>
        </section>

        <section className="panel">
          <h3 className="section-title">Alertas</h3>
          <label className="toggle">
            <input type="checkbox" checked={v.alertas === null} onChange={(e) => mudar('alertas', e.target.checked ? null : [...config.dias])} />
            <span>
              <strong>Usar o padrão</strong>
              <span>{config.dias.length ? config.dias.map((d) => rotuloDias(d)).join(', ') + ' antes' : 'Sem avisos'}</span>
            </span>
          </label>
          <AnimatePresence initial={false}>
            {v.alertas !== null && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="collapse">
                <AlertasEditor dias={v.alertas} onChange={(d) => mudar('alertas', d)} />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="field">
            <span className="field-label">Responsáveis que recebem o aviso</span>
            <PerfisChips selecionados={v.responsaveis} onChange={(r) => mudar('responsaveis', r)} />
            <span className="panel-muted">{v.responsaveis.length ? '' : `Ninguém marcado: avisa ${config.responsaveis.join(' e ')}.`}</span>
          </div>
        </section>

        <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={salvar}>
          {existente ? 'Salvar alterações' : 'Cadastrar'}
        </motion.button>
        {existente && (
          <button type="button" className={confirmar ? 'btn btn-red' : 'btn btn-ghost btn-danger-text'} onClick={excluir}>
            <Trash2 size={18} /> {confirmar ? `Toque de novo para excluir ${existente.id}` : 'Excluir'}
          </button>
        )}
        </fieldset>
      </div>

      <BottomSheet open={!!editando} onClose={() => setEditando(null)} label="Operação de manutenção">
        {editando && (
          <EditorOperacao
            key={editando.op.id}
            inicial={editando.op}
            novo={editando.novo}
            onGuardar={guardarOperacao}
            onRemover={() => removerOperacao(editando.op.id)}
          />
        )}
      </BottomSheet>
    </div>
  )
}

/* ---------- Editor de uma operação ---------- */

function EditorOperacao({ inicial, novo, onGuardar, onRemover }) {
  const [op, setOp] = useState(inicial)
  const [erro, setErro] = useState(false)
  const meses = Number(op.periodicidade) || 0
  const proxima = op.ultima && meses > 0 ? somarMeses(op.ultima, meses) : ''

  function guardar() {
    if (!op.nome.trim() || meses < 1) return setErro(true)
    onGuardar({ ...op, nome: op.nome.trim(), referencia: op.referencia.trim(), periodicidade: meses, proxima })
  }

  return (
    <div className="op-editor">
      <h2 className="display equip-id">{novo ? 'Nova operação' : inicial.nome}</h2>

      <div className={erro && !op.nome.trim() ? 'field field-erro' : 'field'}>
        <label htmlFor="op-nome">
          Nome<span className="req"> (obrigatório)</span>
        </label>
        <input id="op-nome" className="input" list="op-nomes" value={op.nome} placeholder="Ex.: Manutenção anual" onChange={(e) => setOp({ ...op, nome: e.target.value })} />
        <datalist id="op-nomes">
          {NOMES.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </div>

      <fieldset className={erro && meses < 1 ? 'field field-erro' : 'field'}>
        <legend className="field-label">A cada</legend>
        <div className="chips">
          {PERIODOS.map((m) => (
            <button key={m} type="button" className={meses === m ? 'chip chip-on' : 'chip'} aria-pressed={meses === m} onClick={() => setOp({ ...op, periodicidade: m })}>
              {rotuloPeriodo(m)}
            </button>
          ))}
        </div>
        <label className="op-meses">
          <input className="input" type="number" min="1" inputMode="numeric" value={op.periodicidade} onChange={(e) => setOp({ ...op, periodicidade: e.target.value })} />
          meses
        </label>
      </fieldset>

      <div className="field">
        <label htmlFor="op-ref">Referência técnica</label>
        <input id="op-ref" className="input" list="op-refs" value={op.referencia} placeholder="Ex.: NP 4413" onChange={(e) => setOp({ ...op, referencia: e.target.value })} />
        <datalist id="op-refs">
          {REFERENCIAS.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </div>

      <div className="field">
        <label htmlFor="op-ultima">Última vez feita</label>
        <input id="op-ultima" className="input" type="date" max={hoje()} value={op.ultima} onChange={(e) => setOp({ ...op, ultima: e.target.value })} />
      </div>

      <p className="op-editor-prox">
        {proxima ? (
          <>
            Próxima em <strong>{dataBR(proxima)}</strong>, {periodo(meses)} a partir da última.
          </>
        ) : (
          'Sem data: a contagem começa quando a primeira vez for registrada.'
        )}
      </p>

      <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={guardar}>
        {novo ? 'Adicionar operação' : 'Pronto'}
      </motion.button>
      {!novo && (
        <button type="button" className="btn btn-ghost btn-danger-text" onClick={onRemover}>
          <Trash2 size={18} /> Remover operação
        </button>
      )}
      <p className="panel-muted">As mudanças valem depois de salvar o cadastro.</p>
    </div>
  )
}

/* ---------- QR code do equipamento ---------- */

function EtiquetaQR({ el }) {
  const toast = useToast()
  const [img, setImg] = useState(null)
  const [ocupado, setOcupado] = useState('')

  useEffect(() => {
    let vivo = true
    qrDataURL(conteudoQR(el.id), 320).then((u) => vivo && setImg(u))
    return () => {
      vivo = false
    }
  }, [el.id])

  async function rodar(acao) {
    setOcupado(acao)
    try {
      if (acao === 'imprimir') await imprimirEtiquetas([el], 'grande')
      else await baixarEtiquetas([el], 'grande', `qr-${el.id}.pdf`)
    } catch {
      toast('Não foi possível gerar a etiqueta.', 'erro')
    } finally {
      setOcupado('')
    }
  }

  return (
    <section className="panel qr-panel">
      <div className="qr-img">{img ? <img src={img} alt={`QR code de ${el.id}`} /> : <QrCode size={40} />}</div>
      <div className="qr-info">
        <h3 className="section-title">QR code</h3>
        <p className="panel-muted">Cole no equipamento. Ao ler, o app abre a ficha com o histórico.</p>
        <div className="qr-btns">
          <button type="button" className="chip" onClick={() => rodar('imprimir')} disabled={!!ocupado}>
            {ocupado === 'imprimir' ? <span className="spinner spinner-sm" /> : <Printer size={15} />} Imprimir
          </button>
          <button type="button" className="chip" onClick={() => rodar('baixar')} disabled={!!ocupado}>
            {ocupado === 'baixar' ? <span className="spinner spinner-sm" /> : <Download size={15} />} Baixar
          </button>
        </div>
      </div>
    </section>
  )
}

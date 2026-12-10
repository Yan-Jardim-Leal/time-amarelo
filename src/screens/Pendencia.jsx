import { useEffect, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import TopBar from '../components/TopBar'
import EqCard from '../components/EqCard'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { useDados } from '../lib/dados'
import { comoResolvido, edificio, formatarData, idadeTexto } from '../data/mock'

/*
 * Uma pendência nunca fecha sem solução e evidência (RN05): o botão só acende
 * com "como foi resolvido" + foto do relatório. Reporte de visitante primeiro é validado (RN06).
 */
export default function Pendencia({ id }) {
  const nav = useNav()
  const toast = useToast()
  const { pendencias, equipamentos, fechar, validar } = useDados()
  const p = pendencias.find((x) => x.id === id)
  const equip = p && equipamentos.find((e) => e.id === p.equipId)
  const [como, setComo] = useState(null)
  const [foto, setFoto] = useState(null)

  useEffect(() => () => foto && URL.revokeObjectURL(foto), [foto])

  if (!p) return null
  const aConfirmar = p.estado === 'a-confirmar'
  const fechada = p.estado === 'fechada'

  function escolherFoto(e) {
    const f = e.target.files?.[0]
    if (f) setFoto(URL.createObjectURL(f))
  }

  return (
    <div className="screen">
      <TopBar title={p.id} />
      <div className="page">
        {equip && <EqCard equip={equip} />}
        <section>
          <h1 className="display">{p.titulo}</h1>
          <p className="muted">
            {p.rs} · aberta {idadeTexto(p.aberta)} · {p.autor}
          </p>
        </section>

        {fechada && (
          <p className="note">Fechada a {formatarData(p.fechada)} · {p.como}</p>
        )}

        {aConfirmar && (
          <>
            <p className="lead">Reportado sem conta. Ao validar, passa a pendência oficial {p.rs}.</p>
            <div className="pinned">
              <button type="button" className="cta" onClick={() => { validar(p.id, true); toast('Pendência validada.'); nav.pop() }}>
                Validar pendência
              </button>
              <button type="button" className="text-btn" onClick={() => { validar(p.id, false); nav.pop() }}>
                Rejeitar
              </button>
            </div>
          </>
        )}

        {p.estado === 'aberta' && (
          <>
            <button type="button" className="text-btn inline" onClick={() => toast(`Enviado a ${edificio.empresaManutencao.nome} com foto e local.`)}>
              Enviar à empresa de manutenção
            </button>

            <section className="field">
              <h2 className="label">Como foi resolvido?</h2>
              <div className="chips">
                {comoResolvido.map((c) => (
                  <button key={c} type="button" className={como === c ? 'chip on' : 'chip'} aria-pressed={como === c} onClick={() => setComo(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </section>

            <label className="photo-row">
              <input type="file" accept="image/*,application/pdf" capture="environment" hidden onChange={escolherFoto} />
              {foto ? <img src={foto} alt="Evidência anexada" /> : <ImagePlus size={22} strokeWidth={1.8} />}
              <span>{foto ? 'Evidência anexada · trocar' : 'Foto do relatório da empresa'}</span>
            </label>

            <div className="pinned">
              <button
                type="button"
                className="cta"
                disabled={!como || !foto}
                onClick={() => { fechar(p.id, como); toast('Pendência fechada com evidência.'); nav.pop() }}
              >
                Fechar pendência
              </button>
              {(!como || !foto) && <p className="muted small center">Para fechar: como foi resolvido e uma foto.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

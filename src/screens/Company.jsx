import TopBar from '../components/TopBar'
import { useApp } from '../lib/app-context'
import { useDados } from '../lib/dados'
import { edificio, formatarData } from '../data/mock'

export default function Company() {
  const app = useApp()
  const { semRede, setSemRede, reiniciar } = useDados()
  const { empresaManutencao: emp } = edificio

  return (
    <div className="screen">
      <TopBar title="Edifício" />
      <div className="page">
        <section>
          <h1 className="display">{edificio.nome}</h1>
          <p className="muted">{edificio.morada}</p>
        </section>

        <dl className="facts">
          <div><dt>Utilização</dt><dd>{edificio.utilizacao}</dd></div>
          <div><dt>Risco</dt><dd>{edificio.categoria}</dd></div>
          <div><dt>Responsável</dt><dd>{edificio.responsavel}</dd></div>
          <div><dt>Delegado</dt><dd>{edificio.delegado}</dd></div>
          <div><dt>Manutenção</dt><dd>{emp.nome}</dd></div>
          <div><dt>Alvará</dt><dd>{emp.anepc} · até {formatarData(emp.validade)}</dd></div>
        </dl>

        <section>
          <h2 className="label">Demonstração</h2>
          <label className="switch-row">
            <span>
              Simular sem rede
              <span className="muted small">Os registos ficam no telemóvel e seguem quando a rede volta.</span>
            </span>
            <input type="checkbox" role="switch" checked={semRede} onChange={(e) => setSemRede(e.target.checked)} />
          </label>
          <button type="button" className="text-btn inline" onClick={reiniciar}>
            Repor dados de exemplo
          </button>
        </section>

        <div className="stack-actions">
          <button type="button" className="text-btn" onClick={app.reverTutorial}>
            Ver o tutorial de novo
          </button>
          <button type="button" className="text-btn danger" onClick={app.sair}>
            Sair
          </button>
        </div>
      </div>
    </div>
  )
}

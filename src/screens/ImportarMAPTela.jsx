import TopBar from '../components/TopBar'
import ImportarMAP from '../components/ImportarMAP'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'

export default function ImportarMAPTela() {
  const nav = useNav()
  const toast = useToast()
  return (
    <div className="screen">
      <TopBar title="Importar MAP" />
      <div className="importar-inner">
        <p className="panel-muted">Envie o PDF das Medidas de Autoproteção. O app lê o texto e preenche os dados do edifício, os sistemas e equipamentos, a equipa de segurança e os contactos.</p>
        <ImportarMAP
          onConcluido={(v, { criados }) => {
            toast(criados ? `MAP salvo. ${criados} itens no cadastro.` : 'Dados do MAP salvos.')
            nav.pop()
          }}
        />
      </div>
    </div>
  )
}

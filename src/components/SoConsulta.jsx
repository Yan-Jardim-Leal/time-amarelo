import { Eye } from 'lucide-react'
import { usePermissoes } from '../lib/cargos'

/**
 * Aviso para quem não pode alterar o que está na tela (ex.: o consultor).
 * `acao` é a permissão que faltaria; sem ela, mostra só para quem não registra.
 */
export default function SoConsulta({ acao = 'registrar', texto }) {
  const { cargo, pode } = usePermissoes()
  if (pode(acao)) return null
  return (
    <p className="so-consulta" role="note">
      <Eye size={16} aria-hidden />
      <span>
        <strong>Só consulta.</strong> {texto || `Como ${cargo.nome.toLowerCase()}, você vê e exporta os dados, mas não altera.`}
      </span>
    </p>
  )
}

import { ChevronLeft } from 'lucide-react'
import { useNav } from '../lib/navigation'

export default function TopBar({ title, dark = false, right }) {
  const nav = useNav()
  return (
    <header className={dark ? 'topbar topbar-dark' : 'topbar'}>
      <button type="button" className="icon-btn" onClick={nav.pop} aria-label="Voltar">
        <ChevronLeft size={28} strokeWidth={2.4} />
      </button>
      <h1 className="display">{title}</h1>
      <div style={{ marginLeft: 'auto' }}>{right}</div>
    </header>
  )
}

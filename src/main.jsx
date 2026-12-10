import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

/*
 * Começar do zero: abrir o app com ?reset apaga tudo o que ele guardou neste navegador
 * (sessão, tutorial, edifício, registros, plantas e fotos) e recarrega sem o parâmetro.
 * Atalho no terminal: npm run dev:limpo
 */
async function limparTudo() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('sa:'))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    // armazenamento bloqueado: nada a limpar
  }
  await new Promise((ok) => {
    try {
      const req = indexedDB.deleteDatabase('sinal-amarelo')
      req.onsuccess = req.onerror = req.onblocked = () => ok()
    } catch {
      ok()
    }
  })
}

const url = new URL(window.location.href)
if (url.searchParams.has('reset')) {
  url.searchParams.delete('reset')
  limparTudo().then(() => window.location.replace(url.toString()))
} else {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

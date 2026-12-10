import { createContext, useContext } from 'react'

export const AppContext = createContext({ sair() {}, reverTutorial() {}, email: '', perfil: 'gestor' })

export function useApp() {
  return useContext(AppContext)
}

import { createContext, useContext } from 'react'

export const AppContext = createContext({ sair() {}, reverTutorial() {}, montarEdificio() {}, email: '' })

export function useApp() {
  return useContext(AppContext)
}

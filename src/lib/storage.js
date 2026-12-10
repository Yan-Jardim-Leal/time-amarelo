// localStorage pode falhar (aba anônima, dados bloqueados), então tudo passa por try/catch.

const KEY_SESSAO = 'sa:sessao'
const KEY_TUTORIAL = 'sa:tutorial-visto'
const KEY_EDIFICIO = 'sa:edificio-configurado'

function ler(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function gravar(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // sem armazenamento: o app segue funcionando só nesta sessão
  }
}

export const storage = {
  sessao: () => ler(KEY_SESSAO),
  entrar: (email) => gravar(KEY_SESSAO, email),
  sair: () => gravar(KEY_SESSAO, null),
  tutorialVisto: () => ler(KEY_TUTORIAL) === '1',
  marcarTutorial: () => gravar(KEY_TUTORIAL, '1'),
  resetarTutorial: () => gravar(KEY_TUTORIAL, null),
  edificioConfigurado: () => ler(KEY_EDIFICIO) === '1',
  marcarEdificio: () => gravar(KEY_EDIFICIO, '1'),
  resetarEdificio: () => gravar(KEY_EDIFICIO, null),
}

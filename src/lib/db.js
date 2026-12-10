// IndexedDB mínimo para arquivos grandes (plantas e fotos), que não cabem no localStorage.

function abrir() {
  return new Promise((ok, erro) => {
    const req = indexedDB.open('sinal-amarelo', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('arquivos')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => erro(req.error)
  })
}

async function idb(modo, f) {
  const db = await abrir()
  return new Promise((ok, erro) => {
    const tx = db.transaction('arquivos', modo)
    const req = f(tx.objectStore('arquivos'))
    tx.oncomplete = () => ok(req?.result)
    tx.onerror = () => erro(tx.error)
  })
}

export const lerArquivo = (chave) => idb('readonly', (s) => s.get(chave))
export const gravarArquivo = (chave, blob) => idb('readwrite', (s) => s.put(blob, chave))
export const apagarArquivo = (chave) => idb('readwrite', (s) => s.delete(chave))
export const listarChaves = () => idb('readonly', (s) => s.getAllKeys())
export const limparArquivos = () => idb('readwrite', (s) => s.clear())

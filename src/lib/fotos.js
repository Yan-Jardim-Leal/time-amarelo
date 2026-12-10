import { useEffect, useState } from 'react'
import { gravarArquivo, lerArquivo } from './db'

/*
 * Fotos anexadas aos registros. A imagem é reduzida (até 1600 px, JPEG) e guardada no
 * IndexedDB; o registro guarda só o id da foto.
 */

const LADO = 1600

async function reduzir(arquivo) {
  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, LADO / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.82))
}

/** Guarda a foto e devolve o id. */
export async function salvarFoto(arquivo) {
  const blob = await reduzir(arquivo)
  const id = `foto:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
  await gravarArquivo(id, blob)
  return id
}

/** Data URL da foto, para colocar no PDF. */
export async function fotoDataURL(id) {
  const blob = await lerArquivo(id)
  if (!blob) return null
  return new Promise((ok) => {
    const r = new FileReader()
    r.onload = () => ok(r.result)
    r.readAsDataURL(blob)
  })
}

export function useFoto(id) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let u
    let vivo = true
    if (!id) return
    lerArquivo(id)
      .then((blob) => {
        if (vivo && blob) {
          u = URL.createObjectURL(blob)
          setUrl(u)
        }
      })
      .catch(() => {})
    return () => {
      vivo = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [id])
  return url
}

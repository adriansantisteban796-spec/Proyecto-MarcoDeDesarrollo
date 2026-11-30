import { useEffect, useState } from 'react'
import { api } from './api'

const VACIO = { laboratorios: [], categorias: [] }
let enCurso = null

// Nombres de laboratorios y categorías (se piden una sola vez)
export function cargarCatalogos() {
  if (!enCurso) {
    enCurso = api('/api/catalogos').then(r => {
      if (r.ok && r.datos) return r.datos
      enCurso = null // si falló, se vuelve a intentar la próxima vez
      return VACIO
    })
  }
  return enCurso
}

export function useCatalogos() {
  const [catalogos, setCatalogos] = useState(VACIO)

  useEffect(() => {
    let activo = true
    cargarCatalogos().then(c => { if (activo) setCatalogos(c) })
    return () => { activo = false }
  }, [])

  return catalogos
}

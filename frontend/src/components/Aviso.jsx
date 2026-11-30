import { useEffect, useRef } from 'react'

// Aviso dentro de la página (reemplaza a los alert() del sistema anterior)
export default function Aviso({ aviso, onCerrar }) {
  const ref = useRef(null)

  useEffect(() => {
    if (aviso && ref.current) {
      ref.current.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
    }
  }, [aviso])

  if (!aviso) return null

  return (
    <div ref={ref} className={'alert alert-dismissible alert-' + aviso.tipo} role="alert">
      {aviso.texto}
      <button type="button" className="btn-close" onClick={onCerrar}></button>
    </div>
  )
}

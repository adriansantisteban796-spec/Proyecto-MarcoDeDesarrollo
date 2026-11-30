import { useEffect } from 'react'
// Ventana modal reutilizable (usa las clases de Bootstrap, sin su JavaScript)
export default function Modal({ abierto, titulo, icono, onCerrar, children, pie, grande }) {
  useEffect(() => {
    if (!abierto) return
    document.body.classList.add('modal-open')
    const alPresionar = e => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('keydown', alPresionar)
    return () => {
      document.body.classList.remove('modal-open')
      document.removeEventListener('keydown', alPresionar)
    }
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1" role="dialog"
           onMouseDown={e => { if (e.target === e.currentTarget) onCerrar() }}>
        <div className={'modal-dialog modal-dialog-centered' + (grande ? ' modal-lg' : '')}>
          <div className="modal-content border-0 shadow">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title fw-bold">
                {icono && <i className={'bi me-2 ' + icono}></i>}{titulo}
              </h5>
              <button type="button" className="btn-close btn-close-white" onClick={onCerrar}></button>
            </div>
            <div className="modal-body p-4">{children}</div>
            {pie && <div className="modal-footer bg-light">{pie}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show"></div>
    </>
  )
}
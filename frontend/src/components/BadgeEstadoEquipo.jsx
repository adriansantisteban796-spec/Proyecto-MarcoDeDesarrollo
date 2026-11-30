import { ESTADOS_EQUIPO } from '../services/formato'

export default function BadgeEstadoEquipo({ id }) {
  const e = ESTADOS_EQUIPO[id] || { nombre: 'Sin estado', clase: 'bg-secondary', icono: 'bi-question-circle' }

  return (
    <span className={'badge rounded-pill px-3 py-2 ' + e.clase}>
      <i className={'bi me-1 ' + e.icono}></i>{e.nombre}
    </span>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api, mensajeError } from '../services/api'
import { useCatalogos } from '../services/catalogos'
import { hoyISO } from '../services/formato'
import Modal from '../components/Modal'
import Aviso from '../components/Aviso'

const BADGES = {
  PENDIENTE: { clase: 'bg-warning text-dark', icono: 'bi-hourglass-split', texto: 'Pendiente' },
  APROBADA: { clase: 'bg-success', icono: 'bi-check-circle-fill', texto: 'Aprobada' },
  CANCELADA: { clase: 'bg-secondary', icono: 'bi-x-circle-fill', texto: 'Cancelada' }
}

const MENSAJES = { aprobar: 'Reserva aprobada.', cancelar: 'Reserva cancelada.' }

export default function Reservas() {
  const { correo, esCoordinador } = useAuth()
  const catalogos = useCatalogos()

  const [reservas, setReservas] = useState(null)
  const [errorCarga, setErrorCarga] = useState(false)
  const [equipos, setEquipos] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('')
  const [aviso, setAviso] = useState(null)

  const [enEdicion, setEnEdicion] = useState(null)
  const [form, setForm] = useState({ fecha: '', horaInicio: '', horaFin: '' })
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async estado => {
    const r = await api('/api/reservas' + (estado ? '?estado=' + encodeURIComponent(estado) : ''))
    if (!r.ok) {
      setErrorCarga(true)
      setReservas([])
      return
    }
    setErrorCarga(false)
    setReservas(r.datos)
  }, [])

  useEffect(() => {
    cargar('')
    api('/api/equipos').then(e => setEquipos(e.ok ? e.datos : []))
  }, [cargar])

  const cerrarForm = useCallback(() => setEnEdicion(null), [])

  function nombreEquipo(id) {
    if (id == null) return <span className="text-muted">—</span>
    const e = equipos.find(x => x.id_equipo === id)
    if (!e) return 'Equipo ' + id
    return (
      <>
        {e.codigo_inventario}<br />
        <small className="text-muted">{e.nombre}</small>
      </>
    )
  }

  // Las reservas antiguas guardan el nombre del laboratorio; las nuevas, su id
  function laboratorio(valor) {
    const lab = catalogos.laboratorios.find(l => String(l.id) === String(valor))
    return lab ? lab.codigo : valor
  }

  async function ejecutar(accion, r) {
    if (accion === 'eliminar' && !window.confirm('¿Eliminar la reserva R-' + r.id_reserva + '?')) return

    const res = accion === 'eliminar'
      ? await api('/api/reservas/' + r.id_reserva, { method: 'DELETE' })
      : await api('/api/reservas/' + r.id_reserva + '/' + accion, { method: 'PUT' })

    if (res.ok) {
      setAviso({ tipo: 'success', texto: MENSAJES[accion] || 'Reserva eliminada.' })
      cargar(filtroEstado)
    } else {
      setAviso({ tipo: 'danger', texto: mensajeError(res) })
    }
  }

  function abrirEdicion(r) {
    setEnEdicion(r)
    setErrorForm('')
    setForm({ fecha: r.fecha || '', horaInicio: r.horaInicio || '', horaFin: r.horaFin || '' })
  }

  async function guardarEdicion(e) {
    e.preventDefault()
    setErrorForm('')
    setGuardando(true)

    const r = await api('/api/reservas/' + enEdicion.id_reserva, {
      method: 'PUT',
      body: {
        laboratorio: enEdicion.laboratorio,
        id_equipo: enEdicion.id_equipo,
        fecha: form.fecha,
        horaInicio: form.horaInicio,
        horaFin: form.horaFin
      }
    })

    setGuardando(false)

    if (!r.ok) {
      setErrorForm(mensajeError(r))
      return
    }

    setEnEdicion(null)
    setAviso({ tipo: 'success', texto: 'Reserva actualizada.' })
    cargar(filtroEstado)
  }

  // Mismas reglas que el backend: aprobar solo el Coordinador;
  // cancelar solo reservas pendientes, el solicitante o el Coordinador
  function acciones(r) {
    const puedeCancelar = esCoordinador || r.solicitante === correo
    const botones = []

    if (r.estado === 'PENDIENTE' && esCoordinador) {
      botones.push(
        <button key="aprobar" className="btn btn-sm btn-success me-1" onClick={() => ejecutar('aprobar', r)}>
          <i className="bi bi-check-lg"></i> Aprobar
        </button>
      )
    }
    if (r.estado === 'PENDIENTE' && puedeCancelar) {
      botones.push(
        <button key="editar" className="btn btn-sm btn-outline-primary me-1" title="Editar"
                onClick={() => abrirEdicion(r)}>
          <i className="bi bi-pencil"></i>
        </button>,
        <button key="cancelar" className="btn btn-sm btn-outline-danger me-1" onClick={() => ejecutar('cancelar', r)}>
          <i className="bi bi-x-lg"></i> Cancelar
        </button>
      )
    }
    if (esCoordinador) {
      botones.push(
        <button key="eliminar" className="btn btn-sm btn-outline-secondary" title="Eliminar"
                onClick={() => ejecutar('eliminar', r)}>
          <i className="bi bi-trash"></i>
        </button>
      )
    }

    return botones.length ? botones : <span className="text-muted small">—</span>
  }

  function filas() {
    if (reservas === null) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorCarga) {
      return <tr><td colSpan="8" className="text-center text-danger py-4">No se pudieron cargar las reservas.</td></tr>
    }
    if (reservas.length === 0) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">No hay reservas registradas.</td></tr>
    }

    return reservas.map(x => {
      const b = BADGES[x.estado]
      return (
        <tr key={x.id_reserva}>
          <td className="ps-3 fw-bold text-secondary">R-{x.id_reserva}</td>
          <td className="fw-semibold">{laboratorio(x.laboratorio)}</td>
          <td>{nombreEquipo(x.id_equipo)}</td>
          <td>{x.fecha}</td>
          <td>{x.horaInicio} - {x.horaFin}</td>
          <td><small>{x.solicitante || <span className="text-muted">—</span>}</small></td>
          <td className="text-center">
            {b
              ? <span className={'badge rounded-pill px-3 py-2 ' + b.clase}><i className={'bi me-1 ' + b.icono}></i>{b.texto}</span>
              : x.estado}
          </td>
          <td className="text-end pe-3 text-nowrap">{acciones(x)}</td>
        </tr>
      )
    })
  }

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold text-dark mb-1">Reservas de Laboratorio</h2>
          <p className="text-muted mb-0">
            Consulta las solicitudes de reserva. El Coordinador las aprueba; quien la pidió puede cancelarla mientras esté pendiente.
          </p>
        </div>
        <div className="mt-3 mt-md-0">
          <Link to="/inventario" className="btn btn-primary shadow-sm">
            <i className="bi bi-calendar-plus me-1"></i> Reservar un equipo
          </Link>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-center">
            <div className="col-md-4">
              <select className="form-select" value={filtroEstado}
                      onChange={e => setFiltroEstado(e.target.value)}>
                <option value="">Todos los Estados</option>
                <option value="PENDIENTE">Pendiente</option>
                <option value="APROBADA">Aprobada</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-dark" onClick={() => cargar(filtroEstado)}>
                <i className="bi bi-funnel me-1"></i>Filtrar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th className="ps-3">N°</th>
                  <th>Laboratorio</th>
                  <th>Equipo</th>
                  <th>Fecha</th>
                  <th>Horario</th>
                  <th>Solicitante</th>
                  <th className="text-center">Estado</th>
                  <th className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filas()}</tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal abierto={enEdicion !== null} onCerrar={cerrarForm} icono="bi-pencil" titulo="Editar Reserva"
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarForm}>Cancelar</button>
                 <button type="submit" form="formEditarReserva" className="btn btn-primary px-4" disabled={guardando}>
                   {guardando ? 'Guardando...' : 'Guardar cambios'}
                 </button>
               </>
             }>
        {enEdicion && (
          <form id="formEditarReserva" onSubmit={guardarEdicion}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Reserva</label>
              <input type="text" className="form-control bg-light" readOnly
                     value={'R-' + enEdicion.id_reserva + ' · ' + laboratorio(enEdicion.laboratorio)
                       + (enEdicion.id_equipo != null ? ' · equipo ' + enEdicion.id_equipo : '')} />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Fecha de Uso</label>
              <input type="date" className="form-control" required min={hoyISO()}
                     value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} />
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Hora de inicio</label>
                <input type="time" className="form-control" required
                       value={form.horaInicio} onChange={e => setForm({ ...form, horaInicio: e.target.value })} />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Hora de fin</label>
                <input type="time" className="form-control" required
                       value={form.horaFin} onChange={e => setForm({ ...form, horaFin: e.target.value })} />
              </div>
            </div>
            {errorForm && <div className="alert alert-danger py-2 small mb-0">{errorForm}</div>}
          </form>
        )}
      </Modal>
    </div>
  )
}

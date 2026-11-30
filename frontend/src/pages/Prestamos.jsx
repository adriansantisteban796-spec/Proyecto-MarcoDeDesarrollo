import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api, mensajeError } from '../services/api'
import { ahoraParaCampo, fmtFecha, paraCampoFecha } from '../services/formato'
import Modal from '../components/Modal'
import Aviso from '../components/Aviso'

const TEXTOS = {
  devolucion: {
    confirmar: '¿Registrar la devolución del préstamo P-',
    exito: 'Devolución registrada. El equipo vuelve a estar Disponible.'
  },
  cancelar: {
    confirmar: '¿Cancelar el préstamo P-',
    exito: 'Préstamo cancelado. El equipo vuelve a estar Disponible.'
  },
  eliminar: { confirmar: '¿Eliminar el préstamo P-', exito: 'Préstamo eliminado.' }
}

const NUEVO_VACIO = { equipo: '', responsable: '', limite: '' }

function atrasado(p) {
  return p.estado === 'ACTIVO' && p.fecha_limite && new Date(p.fecha_limite) < new Date()
}

function BadgeEstado({ p }) {
  if (atrasado(p)) {
    return <span className="badge rounded-pill bg-danger px-3 py-2"><i className="bi bi-exclamation-circle me-1"></i>Atrasado</span>
  }
  if (p.estado === 'ACTIVO') {
    return <span className="badge rounded-pill bg-warning text-dark px-3 py-2"><i className="bi bi-clock-history me-1"></i>En Préstamo</span>
  }
  if (p.estado === 'DEVUELTO') {
    return <span className="badge rounded-pill bg-success px-3 py-2"><i className="bi bi-check-circle me-1"></i>Devuelto</span>
  }
  if (p.estado === 'CANCELADO') {
    return <span className="badge rounded-pill bg-secondary px-3 py-2"><i className="bi bi-x-circle me-1"></i>Cancelado</span>
  }
  return p.estado
}

export default function Prestamos() {
  const { esCoordinador } = useAuth()

  const [prestamos, setPrestamos] = useState(null)
  const [errorCarga, setErrorCarga] = useState(false)
  const [equipos, setEquipos] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [buscar, setBuscar] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [aviso, setAviso] = useState(null)

  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [formNuevo, setFormNuevo] = useState(NUEVO_VACIO)
  const [errorNuevo, setErrorNuevo] = useState('')

  const [enEdicion, setEnEdicion] = useState(null)
  const [formEd, setFormEd] = useState({ responsable: '', limite: '' })
  const [errorEd, setErrorEd] = useState('')

  const [guardando, setGuardando] = useState(false)

  // El estado lo filtra el backend (GET /api/prestamos?estado=..); "Atrasados" son los activos vencidos
  const recargar = useCallback(async estado => {
    const backend = estado === 'ATRASADO' ? 'ACTIVO' : estado

    const [pr, eq, us] = await Promise.all([
      api('/api/prestamos' + (backend ? '?estado=' + backend : '')),
      api('/api/equipos'),
      api('/api/usuarios')
    ])

    if (!pr.ok) {
      setErrorCarga(true)
      setPrestamos([])
      return
    }

    setErrorCarga(false)
    setPrestamos(pr.datos)
    setEquipos(eq.ok ? eq.datos : [])
    setUsuarios(us.ok ? us.datos : [])
  }, [])

  useEffect(() => {
    recargar('')
  }, [recargar])

  const cerrarNuevo = useCallback(() => setNuevoAbierto(false), [])
  const cerrarEdicion = useCallback(() => setEnEdicion(null), [])

  const equipoDe = id => equipos.find(e => e.id_equipo === id)
  const usuarioDe = correo => usuarios.find(u => u.correo === correo)

  // ---------- Registrar préstamo ----------
  function abrirNuevo() {
    setFormNuevo(NUEVO_VACIO)
    setErrorNuevo('')
    setNuevoAbierto(true)
  }

  async function guardarNuevo(e) {
    e.preventDefault()
    setErrorNuevo('')
    setGuardando(true)

    const r = await api('/api/prestamos', {
      method: 'POST',
      body: {
        id_equipo: Number(formNuevo.equipo),
        responsable: formNuevo.responsable.trim(),
        fecha_limite: formNuevo.limite
      }
    })

    setGuardando(false)

    if (!r.ok) {
      setErrorNuevo(mensajeError(r))
      return
    }

    setNuevoAbierto(false)
    setAviso({ tipo: 'success', texto: 'Préstamo registrado. El equipo pasó a estado En Préstamo.' })
    recargar(filtroEstado)
  }

  // ---------- Editar un préstamo activo ----------
  function abrirEdicion(p) {
    setEnEdicion(p)
    setErrorEd('')
    setFormEd({ responsable: p.responsable || '', limite: paraCampoFecha(p.fecha_limite) })
  }

  async function guardarEdicion(e) {
    e.preventDefault()
    setErrorEd('')
    setGuardando(true)

    const r = await api('/api/prestamos/' + enEdicion.id_prestamo, {
      method: 'PUT',
      body: { responsable: formEd.responsable.trim(), fecha_limite: formEd.limite }
    })

    setGuardando(false)

    if (!r.ok) {
      setErrorEd(mensajeError(r))
      return
    }

    setEnEdicion(null)
    setAviso({ tipo: 'success', texto: 'Préstamo actualizado.' })
    recargar(filtroEstado)
  }

  // ---------- Devolución, cancelación y eliminación ----------
  async function ejecutar(accion, p) {
    if (!window.confirm(TEXTOS[accion].confirmar + p.id_prestamo + '?')) return

    const r = accion === 'eliminar'
      ? await api('/api/prestamos/' + p.id_prestamo, { method: 'DELETE' })
      : await api('/api/prestamos/' + p.id_prestamo + '/' + accion, { method: 'PUT' })

    if (r.ok) {
      setAviso({ tipo: 'success', texto: TEXTOS[accion].exito })
      recargar(filtroEstado)
    } else {
      setAviso({ tipo: 'danger', texto: mensajeError(r) })
    }
  }

  function acciones(p) {
    const botones = []

    if (p.estado === 'ACTIVO') {
      botones.push(
        <button key="editar" className="btn btn-sm btn-outline-primary me-1" title="Editar"
                onClick={() => abrirEdicion(p)}>
          <i className="bi bi-pencil"></i>
        </button>,
        <button key="devolucion" className="btn btn-sm btn-success me-1" onClick={() => ejecutar('devolucion', p)}>
          <i className="bi bi-box-arrow-in-down me-1"></i>Devolución
        </button>,
        <button key="cancelar" className="btn btn-sm btn-outline-danger me-1" onClick={() => ejecutar('cancelar', p)}>
          <i className="bi bi-x-lg"></i> Cancelar
        </button>
      )
    }
    if (esCoordinador) {
      botones.push(
        <button key="eliminar" className="btn btn-sm btn-outline-secondary" title="Eliminar"
                onClick={() => ejecutar('eliminar', p)}>
          <i className="bi bi-trash"></i>
        </button>
      )
    }

    return botones.length ? botones : <span className="text-muted small">—</span>
  }

  function filas() {
    if (prestamos === null) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorCarga) {
      return <tr><td colSpan="8" className="text-center text-danger py-4">No se pudieron cargar los préstamos.</td></tr>
    }

    const texto = buscar.trim().toLowerCase()
    const lista = prestamos.filter(p => {
      const e = equipoDe(p.id_equipo)
      const coincide = !texto
        || (e && (e.codigo_inventario || '').toLowerCase().includes(texto))
        || (p.responsable || '').toLowerCase().includes(texto)
      return coincide && (filtroEstado !== 'ATRASADO' || atrasado(p))
    })

    if (lista.length === 0) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">No hay préstamos que coincidan.</td></tr>
    }

    return lista.map(p => {
      const e = equipoDe(p.id_equipo)
      const u = usuarioDe(p.responsable)
      return (
        <tr key={p.id_prestamo}>
          <td className="ps-3 fw-bold text-secondary">P-{p.id_prestamo}</td>
          <td>
            {e
              ? <><strong>{e.nombre}</strong><br /><small className="text-muted">{e.codigo_inventario}</small></>
              : 'Equipo ' + p.id_equipo}
          </td>
          <td>
            {u && <><span>{u.nombre} {u.apellido}</span><br /></>}
            <small className="text-muted">{p.responsable}</small>
          </td>
          <td>{fmtFecha(p.fecha_salida)}</td>
          <td>{fmtFecha(p.fecha_limite)}</td>
          <td>{fmtFecha(p.fecha_devolucion)}</td>
          <td className="text-center"><BadgeEstado p={p} /></td>
          <td className="text-end pe-3 text-nowrap">{acciones(p)}</td>
        </tr>
      )
    })
  }

  const pieNuevo = (
    <>
      <button type="button" className="btn btn-secondary" onClick={cerrarNuevo}>Cancelar</button>
      <button type="submit" form="formNuevoPrestamo" className="btn btn-primary" disabled={guardando}>
        {guardando ? 'Guardando...' : 'Confirmar Entrega'}
      </button>
    </>
  )

  const pieEdicion = (
    <>
      <button type="button" className="btn btn-secondary" onClick={cerrarEdicion}>Cancelar</button>
      <button type="submit" form="formEditarPrestamo" className="btn btn-primary" disabled={guardando}>
        {guardando ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </>
  )

  const eEdicion = enEdicion ? equipoDe(enEdicion.id_equipo) : null

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold text-dark mb-1">Control de Préstamos y Devoluciones</h2>
          <p className="text-muted mb-0">Gestión de salidas de equipos y registro de devoluciones.</p>
        </div>
        <div className="mt-3 mt-md-0">
          <button className="btn btn-primary shadow-sm" onClick={abrirNuevo}>
            <i className="bi bi-plus-circle me-1"></i> Registrar Préstamo
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
                <input type="text" className="form-control"
                       placeholder="Buscar por código de equipo o correo del responsable..."
                       value={buscar} onChange={e => setBuscar(e.target.value)} />
              </div>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={filtroEstado}
                      onChange={e => setFiltroEstado(e.target.value)}>
                <option value="">Todos los estados</option>
                <option value="ACTIVO">Activos (en posesión)</option>
                <option value="ATRASADO">Atrasados</option>
                <option value="DEVUELTO">Devueltos</option>
                <option value="CANCELADO">Cancelados</option>
              </select>
            </div>
            <div className="col-md-3 d-grid">
              <button className="btn btn-dark" onClick={() => recargar(filtroEstado)}>
                <i className="bi bi-funnel me-1"></i> Filtrar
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
                  <th scope="col" className="ps-3">N°</th>
                  <th scope="col">Equipo</th>
                  <th scope="col">Responsable</th>
                  <th scope="col">Fecha Salida</th>
                  <th scope="col">Fecha Límite</th>
                  <th scope="col">Devolución</th>
                  <th scope="col" className="text-center">Estado</th>
                  <th scope="col" className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filas()}</tbody>
            </table>
          </div>
        </div>
      </div>

      <datalist id="listaUsuarios">
        {usuarios.map(u => <option key={u.correo} value={u.correo}>{u.nombre} {u.apellido}</option>)}
      </datalist>

      {/* Registrar préstamo */}
      <Modal abierto={nuevoAbierto} onCerrar={cerrarNuevo} icono="bi-box-arrow-up-right"
             titulo="Nueva Salida de Equipo" pie={pieNuevo}>
        <form id="formNuevoPrestamo" onSubmit={guardarNuevo}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Equipo Disponible</label>
            <select className="form-select" required value={formNuevo.equipo}
                    onChange={e => setFormNuevo({ ...formNuevo, equipo: e.target.value })}>
              <option value="">Selecciona un equipo...</option>
              {equipos.filter(e => e.id_estado === 1).map(e => (
                <option key={e.id_equipo} value={e.id_equipo}>{e.codigo_inventario} - {e.nombre}</option>
              ))}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Correo del Responsable</label>
            <input type="email" className="form-control" list="listaUsuarios" autoComplete="off" required
                   placeholder="Ej. docente@innovaschools.edu.pe"
                   value={formNuevo.responsable}
                   onChange={e => setFormNuevo({ ...formNuevo, responsable: e.target.value })} />
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Fecha y Hora Límite de Retorno</label>
            <input type="datetime-local" className="form-control" required min={ahoraParaCampo()}
                   value={formNuevo.limite}
                   onChange={e => setFormNuevo({ ...formNuevo, limite: e.target.value })} />
            <div className="form-text">La salida se registra con la fecha y hora actual.</div>
          </div>
          {errorNuevo && <div className="alert alert-danger py-2 small mb-0">{errorNuevo}</div>}
        </form>
      </Modal>

      {/* Editar préstamo */}
      <Modal abierto={enEdicion !== null} onCerrar={cerrarEdicion} icono="bi-pencil"
             titulo="Editar Préstamo" pie={pieEdicion}>
        {enEdicion && (
          <form id="formEditarPrestamo" onSubmit={guardarEdicion}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Equipo</label>
              <input type="text" className="form-control bg-light" readOnly
                     value={eEdicion ? eEdicion.codigo_inventario + ' - ' + eEdicion.nombre : 'Equipo ' + enEdicion.id_equipo} />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Correo del Responsable</label>
              <input type="email" className="form-control" list="listaUsuarios" autoComplete="off" required
                     value={formEd.responsable}
                     onChange={e => setFormEd({ ...formEd, responsable: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Fecha y Hora Límite de Retorno</label>
              <input type="datetime-local" className="form-control" required min={ahoraParaCampo()}
                     value={formEd.limite}
                     onChange={e => setFormEd({ ...formEd, limite: e.target.value })} />
              <div className="form-text">
                Puedes ampliar el plazo o cambiar al responsable mientras el préstamo siga activo.
              </div>
            </div>
            {errorEd && <div className="alert alert-danger py-2 small mb-0">{errorEd}</div>}
          </form>
        )}
      </Modal>
    </div>
  )
}

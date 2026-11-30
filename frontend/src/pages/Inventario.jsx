import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api, mensajeError } from '../services/api'
import { useCatalogos } from '../services/catalogos'
import { fmtFecha, hoyISO, nombreCategoria, nombreLaboratorio } from '../services/formato'
import Modal from '../components/Modal'
import Aviso from '../components/Aviso'
import BadgeEstadoEquipo from '../components/BadgeEstadoEquipo'

const TIPOS_EVENTO = {
  PRESTAMO_SALIDA: 'Salida en préstamo',
  PRESTAMO_DEVOLUCION: 'Devolución',
  INCIDENCIA: 'Incidencia',
  MANTENIMIENTO_INICIO: 'Inicio de mantenimiento',
  MANTENIMIENTO_FIN: 'Fin de mantenimiento',
  RESERVA: 'Reserva'
}

const RESERVA_VACIA = { fecha: '', horario: '' }
const INCIDENCIA_VACIA = { equipo: '', severidad: 'MEDIA', descripcion: '' }
const EQUIPO_VACIO = {
  codigo: '', serie: '', nombre: '', modelo: '', categoria: '', laboratorio: '', descripcion: ''
}

export default function Inventario() {
  const { esCoordinador } = useAuth()
  const catalogos = useCatalogos()

  const [equipos, setEquipos] = useState(null)        // resultado de los filtros (lo que muestra la tabla)
  const [equiposTodos, setEquiposTodos] = useState([]) // todos los equipos (para los selectores)
  const [errorCarga, setErrorCarga] = useState(false)
  const [aviso, setAviso] = useState(null)

  const [buscar, setBuscar] = useState('')
  const [filtroLab, setFiltroLab] = useState('')
  const [filtroCat, setFiltroCat] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')

  const [guardando, setGuardando] = useState(false)

  // Ficha del equipo
  const [ficha, setFicha] = useState(null) // { equipo, estado: 'cargando' | 'error' | 'listo', eventos }

  // Reserva
  const [reservaEq, setReservaEq] = useState(null)
  const [formRes, setFormRes] = useState(RESERVA_VACIA)
  const [errorRes, setErrorRes] = useState('')

  // Incidencia
  const [incAbierto, setIncAbierto] = useState(false)
  const [formInc, setFormInc] = useState(INCIDENCIA_VACIA)
  const [errorInc, setErrorInc] = useState('')

  // Registrar / editar equipo
  const [eqAbierto, setEqAbierto] = useState(false)
  const [eqEnEdicion, setEqEnEdicion] = useState(null)
  const [formEq, setFormEq] = useState(EQUIPO_VACIO)
  const [errorEq, setErrorEq] = useState('')

  // Los filtros los aplica el backend (GET /api/equipos?idLaboratorio=..&idCategoria=..&idEstado=..)
  const consultar = useCallback(async (lab, cat, est) => {
    const params = new URLSearchParams()
    if (lab) params.set('idLaboratorio', lab)
    if (cat) params.set('idCategoria', cat)
    if (est) params.set('idEstado', est)

    const consulta = params.toString()
    const [filtrados, todos] = await Promise.all([
      api('/api/equipos' + (consulta ? '?' + consulta : '')),
      api('/api/equipos')
    ])

    if (!filtrados.ok || !todos.ok) {
      setErrorCarga(true)
      setEquipos([])
      return
    }

    setErrorCarga(false)
    setEquipos(filtrados.datos)
    setEquiposTodos(todos.datos)
  }, [])

  useEffect(() => {
    consultar('', '', '')
  }, [consultar])

  const recargar = () => consultar(filtroLab, filtroCat, filtroEstado)

  const cerrarFicha = useCallback(() => setFicha(null), [])
  const cerrarReserva = useCallback(() => setReservaEq(null), [])
  const cerrarIncidencia = useCallback(() => setIncAbierto(false), [])
  const cerrarEquipo = useCallback(() => setEqAbierto(false), [])

  // ---------- Ficha e historial ----------
  async function abrirFicha(e) {
    setFicha({ equipo: e, estado: 'cargando', eventos: [] })

    const r = await api('/api/historial/' + e.id_equipo)

    setFicha(f => {
      if (!f || f.equipo.id_equipo !== e.id_equipo) return f
      return r.ok
        ? { equipo: e, estado: 'listo', eventos: (r.datos && r.datos.eventos) || [] }
        : { equipo: e, estado: 'error', eventos: [] }
    })
  }

  function ultimoMantenimiento() {
    const cierres = ficha.eventos.filter(x => x.tipo === 'MANTENIMIENTO_FIN')
    return cierres.length ? fmtFecha(cierres[cierres.length - 1].fecha) : 'Sin mantenimientos concluidos'
  }

  // ---------- Reserva ----------
  function abrirReserva(e) {
    setFormRes(RESERVA_VACIA)
    setErrorRes('')
    setReservaEq(e)
  }

  async function enviarReserva(ev) {
    ev.preventDefault()
    setErrorRes('')
    setGuardando(true)

    const [horaInicio, horaFin] = formRes.horario.split('|')

    const r = await api('/api/reservas', {
      method: 'POST',
      body: {
        laboratorio: String(reservaEq.id_laboratorio),
        id_equipo: reservaEq.id_equipo,
        fecha: formRes.fecha,
        horaInicio,
        horaFin
      }
    })

    setGuardando(false)

    if (!r.ok) {
      setErrorRes(mensajeError(r))
      return
    }

    setReservaEq(null)
    setAviso({
      tipo: 'success',
      texto: 'Solicitud de reserva registrada. Quedó en estado Pendiente hasta la aprobación del Coordinador.'
    })
  }

  // ---------- Incidencia ----------
  function abrirIncidencia() {
    setFormInc(INCIDENCIA_VACIA)
    setErrorInc('')
    setIncAbierto(true)
  }

  async function enviarIncidencia(ev) {
    ev.preventDefault()
    setErrorInc('')
    setGuardando(true)

    const r = await api('/api/incidencias', {
      method: 'POST',
      body: {
        id_equipo: Number(formInc.equipo),
        severidad: formInc.severidad,
        descripcion: formInc.descripcion.trim()
      }
    })

    setGuardando(false)

    if (!r.ok) {
      setErrorInc(mensajeError(r))
      return
    }

    setIncAbierto(false)
    setAviso({
      tipo: 'success',
      texto: formInc.severidad === 'CRITICA'
        ? 'Incidencia registrada. El equipo quedó Bloqueado hasta que se resuelva.'
        : 'Incidencia registrada.'
    })
    recargar()
  }

  // ---------- Registrar / editar equipo (Coordinador) ----------
  function abrirFormEquipo(e) {
    setEqEnEdicion(e)
    setErrorEq('')
    setFormEq(e
      ? {
          codigo: e.codigo_inventario || '',
          serie: e.numero_serie || '',
          nombre: e.nombre || '',
          modelo: e.modelo || '',
          categoria: String(e.id_categoria ?? ''),
          laboratorio: String(e.id_laboratorio ?? ''),
          descripcion: e.descripcion || ''
        }
      : EQUIPO_VACIO)
    setEqAbierto(true)
  }

  async function guardarEquipo(ev) {
    ev.preventDefault()
    setErrorEq('')
    setGuardando(true)

    const datos = {
      codigo_inventario: formEq.codigo.trim(),
      numero_serie: formEq.serie.trim(),
      nombre: formEq.nombre.trim(),
      modelo: formEq.modelo.trim(),
      descripcion: formEq.descripcion.trim(),
      id_categoria: Number(formEq.categoria),
      id_laboratorio: Number(formEq.laboratorio)
    }

    // Al editar se conserva el estado actual (lo calcula el sistema)
    if (eqEnEdicion) datos.id_estado = eqEnEdicion.id_estado

    const r = eqEnEdicion
      ? await api('/api/equipos/' + eqEnEdicion.id_equipo, { method: 'PUT', body: datos })
      : await api('/api/equipos', { method: 'POST', body: datos })

    setGuardando(false)

    if (!r.ok) {
      setErrorEq(mensajeError(r))
      return
    }

    setEqAbierto(false)
    setAviso({ tipo: 'success', texto: eqEnEdicion ? 'Equipo actualizado.' : 'Equipo registrado como Disponible.' })
    recargar()
  }

  async function eliminarEquipo(e) {
    if (!window.confirm('¿Eliminar el equipo ' + e.codigo_inventario + ' (' + e.nombre + ')?')) return

    const r = await api('/api/equipos/' + e.id_equipo, { method: 'DELETE' })

    if (!r.ok) {
      setAviso({
        tipo: 'danger',
        texto: 'No se pudo eliminar el equipo. Si tiene préstamos, incidencias o mantenimientos registrados no se puede borrar.'
      })
      return
    }

    setAviso({ tipo: 'success', texto: 'Equipo eliminado.' })
    recargar()
  }

  // ---------- Tabla ----------
  function botonesAccion(e) {
    return (
      <>
        <button className="btn btn-sm btn-outline-info me-1" title="Ver ficha" onClick={() => abrirFicha(e)}>
          <i className="bi bi-eye"></i>
        </button>

        {(e.id_estado === 1 || e.id_estado === 2) && (
          <button className="btn btn-sm btn-primary" onClick={() => abrirReserva(e)}>
            <i className="bi bi-calendar-plus"></i> Reservar
          </button>
        )}
        {e.id_estado === 3 && (
          <button className="btn btn-sm btn-secondary" disabled>
            <i className="bi bi-lock-fill"></i> Taller
          </button>
        )}
        {e.id_estado !== 1 && e.id_estado !== 2 && e.id_estado !== 3 && (
          <button className="btn btn-sm btn-danger" disabled>
            <i className="bi bi-slash-circle"></i> Bloqueado
          </button>
        )}

        {esCoordinador && (
          <>
            <button className="btn btn-sm btn-outline-secondary ms-1" title="Editar"
                    onClick={() => abrirFormEquipo(e)}>
              <i className="bi bi-pencil"></i>
            </button>
            <button className="btn btn-sm btn-outline-danger ms-1" title="Eliminar"
                    onClick={() => eliminarEquipo(e)}>
              <i className="bi bi-trash"></i>
            </button>
          </>
        )}
      </>
    )
  }

  function filas() {
    if (equipos === null) {
      return <tr><td colSpan="6" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorCarga) {
      return <tr><td colSpan="6" className="text-center text-danger py-4">No se pudieron cargar los equipos.</td></tr>
    }

    const texto = buscar.trim().toLowerCase()
    const lista = equipos.filter(e => !texto || [e.codigo_inventario, e.nombre, e.numero_serie, e.modelo]
      .some(v => (v || '').toLowerCase().includes(texto)))

    if (lista.length === 0) {
      return <tr><td colSpan="6" className="text-center text-muted py-4">No hay equipos que coincidan.</td></tr>
    }

    return lista.map(e => (
      <tr key={e.id_equipo}>
        <td className="ps-3 fw-bold text-secondary">{e.codigo_inventario}</td>
        <td>
          <div className="fw-semibold">{e.nombre}</div>
          <small className="text-muted">{e.modelo}{e.numero_serie ? ' · S/N ' + e.numero_serie : ''}</small>
        </td>
        <td>{nombreCategoria(catalogos, e.id_categoria)}</td>
        <td>{nombreLaboratorio(catalogos, e.id_laboratorio)}</td>
        <td className="text-center"><BadgeEstadoEquipo id={e.id_estado} /></td>
        <td className="text-end pe-3">{botonesAccion(e)}</td>
      </tr>
    ))
  }

  const eqFicha = ficha ? ficha.equipo : null

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold text-dark mb-1">Catálogo de Equipos y Disponibilidad</h2>
          <p className="text-muted mb-0">Consulta el estado de los activos y solicita reservas.</p>
        </div>
        <div className="mt-3 mt-md-0">
          <Link to="/reservas" className="btn btn-outline-primary me-2">
            <i className="bi bi-calendar-check me-1"></i>Mis Reservas
          </Link>
          <button className="btn btn-outline-danger me-2" onClick={abrirIncidencia}>
            <i className="bi bi-exclamation-triangle-fill me-1"></i>Reportar Incidencia
          </button>
          {esCoordinador && (
            <button className="btn btn-primary" onClick={() => abrirFormEquipo(null)}>
              <i className="bi bi-plus-circle me-1"></i>Registrar Equipo
            </button>
          )}
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-center">
            <div className="col-md-3">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
                <input type="text" className="form-control" placeholder="Buscar por código, serie o nombre..."
                       value={buscar} onChange={e => setBuscar(e.target.value)} />
              </div>
            </div>
            <div className="col-md-3">
              <select className="form-select" value={filtroLab} onChange={e => setFiltroLab(e.target.value)}>
                <option value="">Todos los Laboratorios</option>
                {catalogos.laboratorios.map(l => (
                  <option key={l.id} value={l.id}>{l.codigo} ({l.nombre})</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filtroCat} onChange={e => setFiltroCat(e.target.value)}>
                <option value="">Todas las Categorías</option>
                {catalogos.categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
                <option value="">Todos los Estados</option>
                <option value="1">Disponible</option>
                <option value="2">En Préstamo</option>
                <option value="3">En Mantenimiento</option>
                <option value="4">Bloqueado</option>
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-dark" onClick={recargar}>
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
                  <th scope="col" className="ps-3">Código</th>
                  <th scope="col">Equipo / Modelo</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">Ubicación</th>
                  <th scope="col" className="text-center">Estado</th>
                  <th scope="col" className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filas()}</tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ==================== RESERVA ==================== */}
      <Modal abierto={reservaEq !== null} onCerrar={cerrarReserva} icono="bi-calendar-check"
             titulo="Solicitar Reserva de Equipo"
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarReserva}>Cancelar</button>
                 <button type="submit" form="formReserva" className="btn btn-primary px-4" disabled={guardando}>
                   {guardando ? 'Enviando...' : 'Enviar Solicitud'}
                 </button>
               </>
             }>
        {reservaEq && (
          <form id="formReserva" onSubmit={enviarReserva}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Equipo a Solicitar</label>
              <input type="text" className="form-control bg-light" readOnly
                     value={reservaEq.nombre + ' (' + reservaEq.codigo_inventario + ')'} />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Laboratorio</label>
              <input type="text" className="form-control bg-light" readOnly
                     value={nombreLaboratorio(catalogos, reservaEq.id_laboratorio)} />
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Fecha de Uso</label>
                <input type="date" className="form-control" required min={hoyISO()}
                       value={formRes.fecha} onChange={e => setFormRes({ ...formRes, fecha: e.target.value })} />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Horario (Bloque)</label>
                <select className="form-select" required value={formRes.horario}
                        onChange={e => setFormRes({ ...formRes, horario: e.target.value })}>
                  <option value="">Selecciona hora...</option>
                  <option value="08:00|10:00">08:00 - 10:00</option>
                  <option value="10:00|12:00">10:00 - 12:00</option>
                  <option value="14:00|16:00">14:00 - 16:00</option>
                  <option value="16:00|18:00">16:00 - 18:00</option>
                </select>
              </div>
            </div>
            {errorRes && <div className="alert alert-danger py-2 small">{errorRes}</div>}
            <div className="alert alert-info py-2 small mb-0">
              <i className="bi bi-info-circle-fill me-1"></i> La solicitud quedará en estado{' '}
              <strong>Pendiente</strong> hasta la aprobación del Coordinador.
            </div>
          </form>
        )}
      </Modal>

      {/* ==================== FICHA DEL EQUIPO ==================== */}
      <Modal abierto={ficha !== null} onCerrar={cerrarFicha} grande cabecera="bg-dark text-white"
             icono="bi-info-circle" titulo="Ficha Técnica del Equipo"
             pie={<button type="button" className="btn btn-secondary" onClick={cerrarFicha}>Cerrar</button>}>
        {ficha && (
          <>
            <ul className="list-group list-group-flush mb-3">
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Código de Inventario:</span><strong>{eqFicha.codigo_inventario}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Equipo:</span><strong>{eqFicha.nombre}</strong>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Modelo / N° de serie:</span>
                <span>{(eqFicha.modelo || '—') + ' / ' + (eqFicha.numero_serie || '—')}</span>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Categoría:</span>
                <span>{nombreCategoria(catalogos, eqFicha.id_categoria)}</span>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Ubicación:</span>
                <span className="badge bg-light text-dark border">
                  {nombreLaboratorio(catalogos, eqFicha.id_laboratorio)}
                </span>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Estado actual:</span>
                <span><BadgeEstadoEquipo id={eqFicha.id_estado} /></span>
              </li>
              <li className="list-group-item d-flex justify-content-between">
                <span className="text-muted">Último mantenimiento:</span>
                <span>
                  {ficha.estado === 'cargando' ? 'Cargando...' : ficha.estado === 'error' ? '—' : ultimoMantenimiento()}
                </span>
              </li>
              <li className="list-group-item">
                <span className="text-muted">Descripción:</span> <span>{eqFicha.descripcion || '—'}</span>
              </li>
            </ul>

            <h6 className="fw-bold"><i className="bi bi-clock-history me-1"></i>Historial del equipo</h6>
            <div className="table-responsive border rounded">
              <table className="table table-sm mb-0">
                <thead className="table-light">
                  <tr><th className="ps-3">Fecha</th><th>Evento</th><th>Detalle</th></tr>
                </thead>
                <tbody>
                  {ficha.estado === 'cargando' && (
                    <tr><td colSpan="3" className="text-center text-muted py-3">Cargando...</td></tr>
                  )}
                  {ficha.estado === 'error' && (
                    <tr><td colSpan="3" className="text-center text-danger py-3">No se pudo cargar el historial.</td></tr>
                  )}
                  {ficha.estado === 'listo' && ficha.eventos.length === 0 && (
                    <tr><td colSpan="3" className="text-center text-muted py-3">Este equipo aún no tiene movimientos.</td></tr>
                  )}
                  {ficha.estado === 'listo' && ficha.eventos.map((x, i) => (
                    <tr key={i}>
                      <td className="ps-3 text-nowrap">{fmtFecha(x.fecha)}</td>
                      <td>{TIPOS_EVENTO[x.tipo] || x.tipo}</td>
                      <td>{x.detalle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Modal>

      {/* ==================== INCIDENCIA ==================== */}
      <Modal abierto={incAbierto} onCerrar={cerrarIncidencia} cabecera="bg-danger text-white"
             icono="bi-shield-exclamation" titulo="Reporte de Incidencia o Falla"
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarIncidencia}>Cancelar</button>
                 <button type="submit" form="formIncidencia" className="btn btn-danger px-4" disabled={guardando}>
                   {guardando ? 'Enviando...' : 'Registrar Incidencia'}
                 </button>
               </>
             }>
        <form id="formIncidencia" onSubmit={enviarIncidencia}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Equipo Afectado</label>
            <select className="form-select" required value={formInc.equipo}
                    onChange={e => setFormInc({ ...formInc, equipo: e.target.value })}>
              <option value="">Selecciona el equipo...</option>
              {equiposTodos.map(e => (
                <option key={e.id_equipo} value={e.id_equipo}>{e.codigo_inventario} - {e.nombre}</option>
              ))}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Severidad de la Falla</label>
            <select className="form-select fw-semibold" required value={formInc.severidad}
                    onChange={e => setFormInc({ ...formInc, severidad: e.target.value })}>
              <option value="BAJA">Baja (uso operativo con observación)</option>
              <option value="MEDIA">Media (requiere revisión técnica)</option>
              <option value="ALTA">Alta (requiere atención pronto)</option>
              <option value="CRITICA">Crítica (bloquea el equipo de inmediato)</option>
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Detalle de la Observación</label>
            <textarea className="form-control" rows="3" required value={formInc.descripcion}
                      placeholder="Explica qué fallo presenta el equipo (ej. pantalla rota, no enciende, sensor descalibrado)..."
                      onChange={e => setFormInc({ ...formInc, descripcion: e.target.value })}></textarea>
          </div>
          {errorInc && <div className="alert alert-danger py-2 small mb-0">{errorInc}</div>}
        </form>
      </Modal>

      {/* ==================== REGISTRAR / EDITAR EQUIPO ==================== */}
      <Modal abierto={eqAbierto} onCerrar={cerrarEquipo} icono="bi-laptop"
             titulo={eqEnEdicion ? 'Editar Equipo' : 'Registrar Equipo'}
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarEquipo}>Cancelar</button>
                 <button type="submit" form="formEquipo" className="btn btn-primary px-4" disabled={guardando}>
                   {guardando ? 'Guardando...' : 'Guardar'}
                 </button>
               </>
             }>
        <form id="formEquipo" onSubmit={guardarEquipo}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Código de inventario</label>
              <input type="text" className="form-control" placeholder="INV-002" required
                     value={formEq.codigo} onChange={e => setFormEq({ ...formEq, codigo: e.target.value })} />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">N° de serie</label>
              <input type="text" className="form-control"
                     value={formEq.serie} onChange={e => setFormEq({ ...formEq, serie: e.target.value })} />
            </div>
          </div>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Nombre</label>
              <input type="text" className="form-control" required
                     value={formEq.nombre} onChange={e => setFormEq({ ...formEq, nombre: e.target.value })} />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Modelo</label>
              <input type="text" className="form-control"
                     value={formEq.modelo} onChange={e => setFormEq({ ...formEq, modelo: e.target.value })} />
            </div>
          </div>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Categoría</label>
              <select className="form-select" required value={formEq.categoria}
                      onChange={e => setFormEq({ ...formEq, categoria: e.target.value })}>
                <option value="">Selecciona...</option>
                {catalogos.categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Laboratorio</label>
              <select className="form-select" required value={formEq.laboratorio}
                      onChange={e => setFormEq({ ...formEq, laboratorio: e.target.value })}>
                <option value="">Selecciona...</option>
                {catalogos.laboratorios.map(l => (
                  <option key={l.id} value={l.id}>{l.codigo} ({l.nombre})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Descripción</label>
            <textarea className="form-control" rows="2" value={formEq.descripcion}
                      onChange={e => setFormEq({ ...formEq, descripcion: e.target.value })}></textarea>
          </div>
          {errorEq && <div className="alert alert-danger py-2 small">{errorEq}</div>}
          <div className="alert alert-info py-2 small mb-0">
            <i className="bi bi-info-circle-fill me-1"></i> Todo equipo nuevo se registra como{' '}
            <strong>Disponible</strong>. Su estado cambia solo con préstamos, incidencias y mantenimientos.
          </div>
        </form>
      </Modal>
    </div>
  )
}

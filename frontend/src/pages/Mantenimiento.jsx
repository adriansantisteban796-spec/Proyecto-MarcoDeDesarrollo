import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api, mensajeError } from '../services/api'
import { fmtFecha, paraCampoFecha } from '../services/formato'
import Modal from '../components/Modal'
import Aviso from '../components/Aviso'

const CERRADOS = ['FINALIZADO', 'COMPLETADO', 'CANCELADO']
const INCIDENCIA_CERRADA = ['RESUELTO', 'CERRADA']

const SEVERIDADES = {
  BAJA: { clase: 'bg-secondary', texto: 'Baja' },
  MEDIA: { clase: 'bg-info text-dark', texto: 'Media' },
  ALTA: { clase: 'bg-warning text-dark', texto: 'Alta' },
  CRITICA: { clase: 'bg-danger', texto: 'Crítica' }
}

// Acciones de las dos tablas (con su confirmación y mensaje de éxito)
const ACCIONES = {
  finalizar: {
    confirmar: id => '¿Concluir el mantenimiento M-' + id + '? El equipo volverá a estar Disponible.',
    llamar: id => api('/api/mantenimientos/' + id + '/finalizar', { method: 'PUT' }),
    exito: 'Mantenimiento concluido. El equipo vuelve a estar Disponible.'
  },
  eliminar: {
    confirmar: id => '¿Eliminar el mantenimiento M-' + id + '?',
    llamar: id => api('/api/mantenimientos/' + id, { method: 'DELETE' }),
    exito: 'Mantenimiento eliminado.'
  },
  resolver: {
    confirmar: id => '¿Marcar la incidencia I-' + id + ' como resuelta?',
    llamar: id => api('/api/incidencias/' + id, { method: 'PUT', body: { estado: 'RESUELTO' } }),
    exito: 'Incidencia resuelta. Si bloqueaba el equipo, vuelve a estar Disponible.'
  },
  eliminarIncidencia: {
    confirmar: id => '¿Eliminar la incidencia I-' + id + '?',
    llamar: id => api('/api/incidencias/' + id, { method: 'DELETE' }),
    exito: 'Incidencia eliminada.'
  }
}

const FORM_VACIO = { equipo: '', tipo: 'PREVENTIVO', inicio: '', fin: '', motivo: '' }

function BadgeMantenimiento({ m }) {
  if (CERRADOS.includes(m.estado)) {
    return <span className="badge rounded-pill bg-success px-3 py-2"><i className="bi bi-check-circle me-1"></i>Concluido</span>
  }
  const empezo = m.fecha_inicio && new Date(m.fecha_inicio) <= new Date()
  return empezo
    ? <span className="badge rounded-pill bg-info text-dark px-3 py-2"><i className="bi bi-gear-fill me-1"></i>En Proceso</span>
    : <span className="badge rounded-pill bg-warning text-dark px-3 py-2"><i className="bi bi-calendar-event me-1"></i>Programado</span>
}

export default function Mantenimiento() {
  const { esCoordinador } = useAuth()

  const [mantenimientos, setMantenimientos] = useState(null)
  const [incidencias, setIncidencias] = useState(null)
  const [errorMant, setErrorMant] = useState(false)
  const [errorInc, setErrorInc] = useState(false)
  const [equipos, setEquipos] = useState([])
  const [criticas, setCriticas] = useState(0)
  const [filtroInc, setFiltroInc] = useState('')
  const [aviso, setAviso] = useState(null)

  const [formAbierto, setFormAbierto] = useState(false)
  const [enEdicion, setEnEdicion] = useState(null)
  const [form, setForm] = useState(FORM_VACIO)
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)

  const recargar = useCallback(async estadoInc => {
    const [mt, inc, todasInc, eq] = await Promise.all([
      api('/api/mantenimientos'),
      api('/api/incidencias' + (estadoInc ? '?estado=' + estadoInc : '')),
      api('/api/incidencias'),
      api('/api/equipos')
    ])

    setEquipos(eq.ok ? eq.datos : [])
    setErrorMant(!mt.ok)
    setErrorInc(!inc.ok)
    setMantenimientos(mt.ok ? mt.datos : [])
    setIncidencias(inc.ok ? inc.datos : [])
    setCriticas(todasInc.ok
      ? todasInc.datos.filter(i => i.severidad === 'CRITICA' && !INCIDENCIA_CERRADA.includes(i.estado)).length
      : 0)
  }, [])

  useEffect(() => {
    recargar('')
  }, [recargar])

  const cerrarForm = useCallback(() => setFormAbierto(false), [])

  function equipoHtml(id) {
    const e = equipos.find(x => x.id_equipo === id)
    if (!e) return 'Equipo ' + id
    return <><strong>{e.nombre}</strong><br /><small className="text-muted">{e.codigo_inventario}</small></>
  }

  // ---------- Programar o editar un mantenimiento ----------
  function abrirForm(m) {
    setEnEdicion(m)
    setErrorForm('')
    setForm(m
      ? {
          equipo: String(m.id_equipo),
          tipo: m.tipo || 'PREVENTIVO',
          inicio: paraCampoFecha(m.fecha_inicio),
          fin: paraCampoFecha(m.fecha_fin),
          motivo: m.motivo || ''
        }
      : FORM_VACIO)
    setFormAbierto(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setErrorForm('')
    setGuardando(true)

    const cuerpo = {
      id_equipo: Number(form.equipo),
      tipo: form.tipo,
      motivo: form.motivo.trim()
    }
    if (form.inicio) cuerpo.fecha_inicio = form.inicio
    if (form.fin) cuerpo.fecha_fin = form.fin

    const r = enEdicion
      ? await api('/api/mantenimientos/' + enEdicion.id_mantenimiento, { method: 'PUT', body: cuerpo })
      : await api('/api/mantenimientos', { method: 'POST', body: cuerpo })

    setGuardando(false)

    if (!r.ok) {
      setErrorForm(mensajeError(r))
      return
    }

    setFormAbierto(false)
    setAviso({
      tipo: 'success',
      texto: enEdicion
        ? 'Mantenimiento actualizado.'
        : 'Mantenimiento programado. El equipo no se podrá reservar dentro de ese rango.'
    })
    recargar(filtroInc)
  }

  // ---------- Acciones de las tablas ----------
  async function ejecutar(nombre, id) {
    const accion = ACCIONES[nombre]
    if (!window.confirm(accion.confirmar(id))) return

    const r = await accion.llamar(id)

    if (r.ok) {
      setAviso({ tipo: 'success', texto: accion.exito })
      recargar(filtroInc)
    } else {
      setAviso({ tipo: 'danger', texto: mensajeError(r) })
    }
  }

  function filasMantenimientos() {
    if (mantenimientos === null) {
      return <tr><td colSpan="7" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorMant) {
      return <tr><td colSpan="7" className="text-center text-danger py-4">No se pudieron cargar los mantenimientos.</td></tr>
    }
    if (mantenimientos.length === 0) {
      return <tr><td colSpan="7" className="text-center text-muted py-4">No hay órdenes de mantenimiento.</td></tr>
    }

    return mantenimientos.map(m => {
      const cerrado = CERRADOS.includes(m.estado)
      const botones = []

      if (!cerrado) {
        botones.push(
          <button key="editar" className="btn btn-sm btn-outline-primary me-1" title="Editar"
                  onClick={() => abrirForm(m)}>
            <i className="bi bi-pencil"></i>
          </button>,
          <button key="finalizar" className="btn btn-sm btn-outline-success me-1"
                  onClick={() => ejecutar('finalizar', m.id_mantenimiento)}>
            <i className="bi bi-check2-all me-1"></i>Concluir trabajo
          </button>
        )
      }
      if (esCoordinador) {
        botones.push(
          <button key="eliminar" className="btn btn-sm btn-outline-secondary" title="Eliminar"
                  onClick={() => ejecutar('eliminar', m.id_mantenimiento)}>
            <i className="bi bi-trash"></i>
          </button>
        )
      }

      return (
        <tr key={m.id_mantenimiento}>
          <td className="ps-3 fw-bold text-secondary">M-{m.id_mantenimiento}</td>
          <td>{equipoHtml(m.id_equipo)}</td>
          <td>
            <span className={'badge ' + (m.tipo === 'CORRECTIVO' ? 'bg-danger' : 'bg-light text-dark border')}>
              {m.tipo || '—'}
            </span> {m.motivo}
          </td>
          <td>{fmtFecha(m.fecha_inicio)}</td>
          <td>{fmtFecha(m.fecha_fin)}</td>
          <td className="text-center"><BadgeMantenimiento m={m} /></td>
          <td className="text-end pe-3 text-nowrap">
            {botones.length ? botones : <span className="text-muted small">—</span>}
          </td>
        </tr>
      )
    })
  }

  function filasIncidencias() {
    if (incidencias === null) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorInc) {
      return <tr><td colSpan="8" className="text-center text-danger py-4">No se pudieron cargar las incidencias.</td></tr>
    }
    if (incidencias.length === 0) {
      return <tr><td colSpan="8" className="text-center text-muted py-4">No hay incidencias.</td></tr>
    }

    return incidencias.map(i => {
      const abierta = !INCIDENCIA_CERRADA.includes(i.estado)
      const sev = SEVERIDADES[i.severidad]
      const botones = []

      if (abierta) {
        botones.push(
          <button key="resolver" className="btn btn-sm btn-outline-success me-1"
                  onClick={() => ejecutar('resolver', i.id_incidencia)}>
            <i className="bi bi-check2 me-1"></i>Marcar resuelta
          </button>
        )
      }
      if (esCoordinador) {
        botones.push(
          <button key="eliminar" className="btn btn-sm btn-outline-secondary" title="Eliminar"
                  onClick={() => ejecutar('eliminarIncidencia', i.id_incidencia)}>
            <i className="bi bi-trash"></i>
          </button>
        )
      }

      return (
        <tr key={i.id_incidencia}>
          <td className="ps-3 fw-bold text-secondary">I-{i.id_incidencia}</td>
          <td>{equipoHtml(i.id_equipo)}</td>
          <td className="text-center">
            {sev ? <span className={'badge ' + sev.clase}>{sev.texto}</span> : (i.severidad || '—')}
          </td>
          <td>{i.descripcion}</td>
          <td><small>{i.reportado_por}</small></td>
          <td>{fmtFecha(i.fecha_reporte)}</td>
          <td className="text-center">
            {abierta
              ? <span className="badge rounded-pill bg-danger px-3 py-2">Abierta</span>
              : <span className="badge rounded-pill bg-success px-3 py-2">Resuelta</span>}
          </td>
          <td className="text-end pe-3 text-nowrap">
            {botones.length ? botones : <span className="text-muted small">—</span>}
          </td>
        </tr>
      )
    })
  }

  const abiertos = (mantenimientos || []).filter(m => !CERRADOS.includes(m.estado)).length
  const concluidos = (mantenimientos || []).filter(m => ['FINALIZADO', 'COMPLETADO'].includes(m.estado)).length

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold text-dark mb-1">Mantenimiento e Incidencias</h2>
          <p className="text-muted mb-0">
            Programación de mantenimientos preventivos y correctivos, y seguimiento de las fallas reportadas.
          </p>
        </div>
        <div className="mt-3 mt-md-0">
          <button className="btn btn-warning shadow-sm fw-semibold" onClick={() => abrirForm(null)}>
            <i className="bi bi-tools me-1"></i> Programar Mantenimiento
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card border-0 bg-white p-3 shadow-sm rounded-3 border-start border-warning border-4">
            <span className="text-muted small">Mantenimientos en curso o programados</span>
            <h3 className="fw-bold text-dark mb-0">{abiertos}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 bg-white p-3 shadow-sm rounded-3 border-start border-danger border-4">
            <span className="text-muted small">Incidencias críticas sin resolver</span>
            <h3 className="fw-bold text-dark mb-0">{criticas}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 bg-white p-3 shadow-sm rounded-3 border-start border-success border-4">
            <span className="text-muted small">Mantenimientos concluidos</span>
            <h3 className="fw-bold text-dark mb-0">{concluidos}</h3>
          </div>
        </div>
      </div>

      <h5 className="fw-bold mb-3"><i className="bi bi-tools me-1"></i>Órdenes de mantenimiento</h5>
      <div className="card shadow-sm border-0 mb-5">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th scope="col" className="ps-3">N°</th>
                  <th scope="col">Equipo</th>
                  <th scope="col">Tipo y trabajo</th>
                  <th scope="col">Fecha Inicio</th>
                  <th scope="col">Fecha Fin</th>
                  <th scope="col" className="text-center">Estado</th>
                  <th scope="col" className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filasMantenimientos()}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0"><i className="bi bi-exclamation-triangle me-1"></i>Incidencias reportadas</h5>
        <select className="form-select w-auto" value={filtroInc}
                onChange={e => { setFiltroInc(e.target.value); recargar(e.target.value) }}>
          <option value="">Todas</option>
          <option value="ABIERTA">Abiertas</option>
          <option value="RESUELTO">Resueltas</option>
        </select>
      </div>
      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th scope="col" className="ps-3">N°</th>
                  <th scope="col">Equipo</th>
                  <th scope="col" className="text-center">Severidad</th>
                  <th scope="col">Descripción</th>
                  <th scope="col">Reportado por</th>
                  <th scope="col">Fecha</th>
                  <th scope="col" className="text-center">Estado</th>
                  <th scope="col" className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filasIncidencias()}</tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal abierto={formAbierto} onCerrar={cerrarForm} cabecera="bg-warning text-dark"
             icono={enEdicion ? 'bi-pencil' : 'bi-calendar-plus'}
             titulo={enEdicion ? 'Editar Orden M-' + enEdicion.id_mantenimiento : 'Nueva Orden de Mantenimiento'}
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarForm}>Cancelar</button>
                 <button type="submit" form="formMantenimiento" className="btn btn-warning fw-semibold"
                         disabled={guardando}>
                   {guardando ? 'Guardando...' : (enEdicion ? 'Guardar cambios' : 'Registrar Orden')}
                 </button>
               </>
             }>
        <form id="formMantenimiento" onSubmit={guardar}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Equipo</label>
            <select className="form-select" required disabled={!!enEdicion} value={form.equipo}
                    onChange={e => setForm({ ...form, equipo: e.target.value })}>
              <option value="">Selecciona el equipo...</option>
              {equipos.map(e => (
                <option key={e.id_equipo} value={e.id_equipo}>{e.codigo_inventario} - {e.nombre}</option>
              ))}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Tipo</label>
            <select className="form-select" required value={form.tipo}
                    onChange={e => setForm({ ...form, tipo: e.target.value })}>
              <option value="PREVENTIVO">Preventivo</option>
              <option value="CORRECTIVO">Correctivo</option>
            </select>
          </div>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Inicio</label>
              <input type="datetime-local" className="form-control" value={form.inicio}
                     onChange={e => setForm({ ...form, inicio: e.target.value })} />
              <div className="form-text">Si lo dejas vacío empieza ahora.</div>
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Fin estimado</label>
              <input type="datetime-local" className="form-control" value={form.fin}
                     onChange={e => setForm({ ...form, fin: e.target.value })} />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Trabajo a realizar</label>
            <textarea className="form-control" rows="3" required value={form.motivo}
                      placeholder="Limpieza, cambio de pasta térmica, reemplazo de partes..."
                      onChange={e => setForm({ ...form, motivo: e.target.value })}></textarea>
          </div>
          {errorForm && <div className="alert alert-danger py-2 small">{errorForm}</div>}
          <div className="alert alert-warning py-2 small mb-0">
            <i className="bi bi-exclamation-circle me-1"></i> Dentro del rango de fechas el equipo <strong>no se podrá reservar</strong>.
            Si el mantenimiento empieza ahora, el equipo pasa a <strong>En Mantenimiento</strong> y no se podrá prestar.
          </div>
        </form>
      </Modal>
    </div>
  )
}

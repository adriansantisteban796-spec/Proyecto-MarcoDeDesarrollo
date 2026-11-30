import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api, mensajeError } from '../services/api'
import Modal from '../components/Modal'

const FORM_VACIO = { nombre: '', apellido: '', correo: '', rol: 'Docente', password: '' }

export default function Usuarios() {
  const { correo: miCorreo, esCoordinador } = useAuth()

  const [usuarios, setUsuarios] = useState(null)
  const [errorCarga, setErrorCarga] = useState(false)
  const [aviso, setAviso] = useState(null)

  const [formAbierto, setFormAbierto] = useState(false)
  const [enEdicion, setEnEdicion] = useState(null)
  const [form, setForm] = useState(FORM_VACIO)
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)

  const recargar = useCallback(async () => {
    const r = await api('/api/usuarios')
    if (!r.ok) {
      setErrorCarga(true)
      setUsuarios([])
      return
    }
    setErrorCarga(false)
    setUsuarios(r.datos)
  }, [])

  useEffect(() => {
    if (esCoordinador) recargar()
  }, [esCoordinador, recargar])

  const cerrarForm = useCallback(() => setFormAbierto(false), [])

  // Solo el Coordinador administra usuarios
  if (!esCoordinador) return <Navigate to="/" replace />

  function cambiar(campo, valor) {
    setForm(f => ({ ...f, [campo]: valor }))
  }

  function abrirForm(u) {
    setEnEdicion(u)
    setErrorForm('')
    setForm(u
      ? { nombre: u.nombre || '', apellido: u.apellido || '', correo: u.correo, rol: u.rol, password: '' }
      : FORM_VACIO)
    setFormAbierto(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setErrorForm('')
    setGuardando(true)

    const cuerpo = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      correo: form.correo.trim(),
      rol: form.rol
    }
    if (form.password) cuerpo.password = form.password

    const r = enEdicion
      ? await api('/api/usuarios/' + encodeURIComponent(enEdicion.correo), { method: 'PUT', body: cuerpo })
      : await api('/api/usuarios', { method: 'POST', body: cuerpo })

    setGuardando(false)

    if (!r.ok) {
      setErrorForm(mensajeError(r))
      return
    }

    setFormAbierto(false)
    setAviso({ tipo: 'success', texto: enEdicion ? 'Usuario actualizado.' : 'Usuario registrado.' })
    recargar()
  }

  async function eliminar(u) {
    if (!window.confirm('¿Eliminar al usuario ' + u.correo + '?')) return

    const r = await api('/api/usuarios/' + encodeURIComponent(u.correo), { method: 'DELETE' })

    if (r.ok) {
      setAviso({ tipo: 'success', texto: 'Usuario eliminado.' })
      recargar()
    } else {
      setAviso({ tipo: 'danger', texto: mensajeError(r) })
    }
  }

  function filas() {
    if (usuarios === null) {
      return <tr><td colSpan="4" className="text-center text-muted py-4">Cargando...</td></tr>
    }
    if (errorCarga) {
      return <tr><td colSpan="4" className="text-center text-danger py-4">No se pudieron cargar los usuarios.</td></tr>
    }
    if (usuarios.length === 0) {
      return <tr><td colSpan="4" className="text-center text-muted py-4">No hay usuarios.</td></tr>
    }

    return usuarios.map(u => {
      const esYo = u.correo === miCorreo
      return (
        <tr key={u.correo}>
          <td className="ps-3 fw-semibold">{u.nombre} {u.apellido}</td>
          <td>{u.correo}</td>
          <td><span className="badge bg-light text-dark border">{u.rol}</span></td>
          <td className="text-end pe-3 text-nowrap">
            <button className="btn btn-sm btn-outline-secondary me-1" title="Editar"
                    onClick={() => abrirForm(u)}>
              <i className="bi bi-pencil"></i>
            </button>
            <button className="btn btn-sm btn-outline-danger"
                    title={esYo ? 'No puedes eliminar tu propio usuario' : 'Eliminar'}
                    disabled={esYo} onClick={() => eliminar(u)}>
              <i className="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      )
    })
  }

  return (
    <div className="container my-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold text-dark mb-1">Usuarios del Sistema</h2>
          <p className="text-muted mb-0">
            Registro de docentes, estudiantes y técnicos con correo institucional.
          </p>
        </div>
        <div className="mt-3 mt-md-0">
          <button className="btn btn-primary shadow-sm" onClick={() => abrirForm(null)}>
            <i className="bi bi-person-plus me-1"></i> Registrar Usuario
          </button>
        </div>
      </div>

      {aviso && (
        <div className={'alert alert-dismissible alert-' + aviso.tipo} role="alert">
          {aviso.texto}
          <button type="button" className="btn-close" onClick={() => setAviso(null)}></button>
        </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th scope="col" className="ps-3">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Rol</th>
                  <th scope="col" className="text-end pe-3">Acción</th>
                </tr>
              </thead>
              <tbody>{filas()}</tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal abierto={formAbierto} onCerrar={cerrarForm} icono="bi-person-plus"
             titulo={enEdicion ? 'Editar Usuario' : 'Registrar Usuario'}
             pie={
               <>
                 <button type="button" className="btn btn-secondary" onClick={cerrarForm}>
                   Cancelar
                 </button>
                 <button type="submit" form="formUsuario" className="btn btn-primary px-4"
                         disabled={guardando}>
                   {guardando ? 'Guardando...' : 'Guardar'}
                 </button>
               </>
             }>
        <form id="formUsuario" onSubmit={guardar}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Nombre</label>
              <input type="text" className="form-control" required
                     value={form.nombre} onChange={e => cambiar('nombre', e.target.value)} />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Apellido</label>
              <input type="text" className="form-control" required
                     value={form.apellido} onChange={e => cambiar('apellido', e.target.value)} />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Correo institucional</label>
            <input type="email" className="form-control" placeholder="usuario@innovaschools.edu.pe"
                   required readOnly={!!enEdicion}
                   value={form.correo} onChange={e => cambiar('correo', e.target.value)} />
          </div>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Rol</label>
              <select className="form-select" required
                      value={form.rol} onChange={e => cambiar('rol', e.target.value)}>
                <option value="Docente">Docente</option>
                <option value="Estudiante">Estudiante</option>
                <option value="Tecnico">Técnico</option>
                <option value="Coordinador">Coordinador</option>
              </select>
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label fw-semibold">Contraseña</label>
              <input type="password" className="form-control" autoComplete="new-password"
                     required={!enEdicion}
                     value={form.password} onChange={e => cambiar('password', e.target.value)} />
              <div className="form-text">
                {enEdicion ? 'Déjala vacía para conservar la actual.' : 'Se guarda cifrada.'}
              </div>
            </div>
          </div>

          {errorForm && <div className="alert alert-danger py-2 small mb-0">{errorForm}</div>}
        </form>
      </Modal>
    </div>
  )
}
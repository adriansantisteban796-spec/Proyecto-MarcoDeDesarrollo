import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const SUBTITULOS = {
  '/': 'Plataforma Institucional de Laboratorios',
  '/inventario': 'Plataforma de Control y Préstamo de Laboratorio',
  '/reservas': 'Reserva de Laboratorios',
  '/prestamos': 'Módulo de Circulación y Control de Activos',
  '/mantenimiento': 'Módulo de Taller y Soporte Técnico',
  '/usuarios': 'Administración de Usuarios'
}

export default function Layout() {
  const { correo, rol, esCoordinador, cerrar } = useAuth()
  const { pathname } = useLocation()

  const enlaces = [
    ['/', 'Inicio'],
    ['/inventario', 'Inventario'],
    ['/reservas', 'Reservas'],
    ['/prestamos', 'Préstamos'],
    ['/mantenimiento', 'Mantenimiento']
  ]
  if (esCoordinador) enlaces.push(['/usuarios', 'Usuarios'])

  return (
    <>
      <nav className="bg-dark text-white py-2">
        <div className="container-fluid d-flex justify-content-between align-items-center">
          <span className="small text-secondary">{SUBTITULOS[pathname] || ''}</span>
          <div className="d-flex align-items-center gap-3">
            <span className="badge bg-primary px-3 py-2">Rol: {rol || '—'}</span>
            <span className="small text-light">{correo}</span>
            <button className="btn btn-outline-danger btn-sm" onClick={cerrar}>
              <i className="bi bi-box-arrow-right"></i> Salir
            </button>
          </div>
        </div>
      </nav>

      <nav className="navbar navbar-expand-lg bg-body-tertiary border-bottom shadow-sm sticky-top">
        <div className="container-fluid">
          <Link className="navbar-brand fw-bold text-primary" to="/">
            <i className="bi bi-cpu me-1"></i>Innova Schools
          </Link>
          <button className="navbar-toggler" type="button"
                  data-bs-toggle="collapse" data-bs-target="#menuPrincipal">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="menuPrincipal">
            <div className="navbar-nav ms-auto">
              {enlaces.map(([ruta, texto]) => (
                <NavLink key={ruta} to={ruta} end={ruta === '/'}
                         className={({ isActive }) =>
                           'nav-link' + (isActive ? ' active fw-bold' : '')}>
                  {texto}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <main>
        <Outlet />
      </main>
    </>
  )
}
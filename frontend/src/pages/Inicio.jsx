import { Link } from 'react-router-dom'

const tarjetas = [
  {
    ruta: '/inventario',
    icono: 'bi-laptop',
    color: 'text-primary',
    titulo: 'Inventario',
    texto: 'Consulta laptops, sensores y kits de robótica disponibles.'
  },
  {
    ruta: '/prestamos',
    icono: 'bi-arrow-left-right',
    color: 'text-success',
    titulo: 'Préstamos',
    texto: 'Control de entregas, devoluciones y asignación de responsables.'
  },
  {
    ruta: '/mantenimiento',
    icono: 'bi-tools',
    color: 'text-warning',
    titulo: 'Mantenimiento',
    texto: 'Seguimiento técnico y prevención de asignación de equipos dañados.'
  },
  {
    ruta: '/reservas',
    icono: 'bi-calendar-check',
    color: 'text-info',
    titulo: 'Mis Reservas',
    texto: 'Horarios programados y confirmaciones de solicitudes.'
  }
]

export default function Inicio() {
  return (
    <div className="split-layout">
      <div className="text-content">
        <header className="mb-4">
          <span className="badge rounded-pill bg-light text-primary border px-3 py-2 mb-3 fw-semibold">
            Sistema de Préstamos y Control
          </span>
          <h1 className="display-6 fw-bold text-dark">Tu tecnología, siempre disponible</h1>
          <p className="text-muted lead fs-6">
            Organiza, reserva y gestiona los equipos tecnológicos de manera rápida, segura y transparente.
          </p>
          <div className="d-flex gap-2">
            <Link to="/inventario" className="btn btn-primary px-4 py-2 shadow-sm">
              <i className="bi bi-grid-fill me-1"></i> Ver Catálogo Completo
            </Link>
          </div>
        </header>

        <section className="row g-3 mb-4">
          {tarjetas.map(t => (
            <div className="col-sm-6" key={t.ruta}>
              <Link to={t.ruta} className="text-decoration-none">
                <div className="card h-100 border-0 bg-light p-3 shadow-sm rounded-3">
                  <div className="d-flex align-items-center mb-2">
                    <div className={'bg-white p-2 rounded-2 shadow-sm me-3 ' + t.color}>
                      <i className={'bi fs-5 ' + t.icono}></i>
                    </div>
                    <h6 className="fw-bold text-dark mb-0">{t.titulo}</h6>
                  </div>
                  <small className="text-muted">{t.texto}</small>
                </div>
              </Link>
            </div>
          ))}
        </section>

        <footer className="pt-3 border-top text-muted small d-flex justify-content-between align-items-center">
          <span><strong>Innova Schools</strong> &copy; 2026</span>
          <span className="text-secondary"><i className="bi bi-cpu me-1"></i> Control de Activos</span>
        </footer>
      </div>

      <div className="image-sidebar"></div>
    </div>
  )
}
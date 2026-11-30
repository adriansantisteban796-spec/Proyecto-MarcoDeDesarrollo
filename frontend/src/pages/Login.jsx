import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../assets/Css/login.css'

export default function Login() {
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [verPass, setVerPass] = useState(false)
  const [error, setError] = useState('')
  const { iniciar } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    document.body.classList.add('login-page')
    return () => document.body.classList.remove('login-page')
  }, [])

  async function enviar(e) {
    e.preventDefault()
    setError('')

    try {
      const respuesta = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correo.trim(), password })
      })
      const texto = await respuesta.text()

      if (!respuesta.ok) {
        setError(texto || 'Correo o contraseña incorrectos')
        return
      }

      const token = texto.trim()
      let rol
      try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        rol = JSON.parse(atob(payload)).rol
      } catch {
        setError('No se pudo interpretar el token recibido')
        return
      }

      if (!rol) {
        setError('El token no contiene el rol del usuario')
        return
      }

      iniciar(token, correo.trim(), rol)
      navigate('/')
    } catch {
      setError('No se pudo conectar con el servidor')
    }
  }

  return (
    <div className="card card-login p-4 p-md-5">
      <div className="text-center mb-4">
        <div className="login-logo text-white d-inline-flex align-items-center justify-content-center rounded-circle mb-3">
          <i className="bi bi-shield-lock-fill fs-2"></i>
        </div>
        <h3 className="fw-bold text-dark mb-1">Innova Schools</h3>
        <p className="text-muted small mb-0">Gestion de Reservas de Laboratorio</p>
      </div>

      {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}

      <form onSubmit={enviar}>
        <div className="mb-3">
          <label htmlFor="correo" className="form-label fw-semibold text-secondary">
            Correo Institucional
          </label>
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-envelope"></i></span>
            <input type="email" id="correo" className="form-control"
                   placeholder="usuario@innovaschools.edu.pe" required
                   value={correo} onChange={e => setCorreo(e.target.value)} />
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label fw-semibold text-secondary">
            Contraseña
          </label>
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-key"></i></span>
            <input type={verPass ? 'text' : 'password'} id="password"
                   className="form-control" placeholder="••••••••" required
                   value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="btn toggle-pass"
                    onClick={() => setVerPass(!verPass)}
                    aria-label="Mostrar contraseña">
              <i className={'bi ' + (verPass ? 'bi-eye-slash' : 'bi-eye')}></i>
            </button>
          </div>
        </div>

        <button type="submit"
                className="btn btn-primary btn-login w-100 py-2 fw-semibold shadow-sm mt-2">
          <i className="bi bi-box-arrow-in-right me-1"></i>Ingresar al Sistema
        </button>
      </form>

      <p className="login-footer text-center mt-4 mb-0">&copy; Innova Schools · Laboratorio</p>
    </div>
  )
}

import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RutaProtegida() {
  const { token, correo } = useAuth()

  if (!token || !correo) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

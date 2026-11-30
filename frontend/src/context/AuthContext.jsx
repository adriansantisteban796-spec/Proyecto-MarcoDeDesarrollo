import { createContext, useContext, useState } from 'react'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState({
    token: localStorage.getItem('token') || '',
    correo: localStorage.getItem('usuarioActivo') || '',
    rol: localStorage.getItem('rolActivo') || ''
  })

  function iniciar(token, correo, rol) {
    localStorage.setItem('token', token)
    localStorage.setItem('usuarioActivo', correo)
    localStorage.setItem('rolActivo', rol)
    setSesion({ token, correo, rol })
  }

  function cerrar() {
    localStorage.removeItem('token')
    localStorage.removeItem('usuarioActivo')
    localStorage.removeItem('rolActivo')
    setSesion({ token: '', correo: '', rol: '' })
  }

  const value = {
    ...sesion,
    esCoordinador: sesion.rol === 'Coordinador',
    iniciar,
    cerrar
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

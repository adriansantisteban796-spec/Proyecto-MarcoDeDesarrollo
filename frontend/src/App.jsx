import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RutaProtegida from './components/RutaProtegida'
import Layout from './components/Layout'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Inventario from './pages/Inventario'
import Reservas from './pages/Reservas'
import Prestamos from './pages/Prestamos'
import Mantenimiento from './pages/Mantenimiento'
import Usuarios from './pages/Usuarios'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RutaProtegida />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Inicio />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/reservas" element={<Reservas />} />
              <Route path="/prestamos" element={<Prestamos />} />
              <Route path="/mantenimiento" element={<Mantenimiento />} />
              <Route path="/usuarios" element={<Usuarios />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

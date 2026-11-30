export function getToken() {
  return localStorage.getItem('token') || ''
}

export async function api(ruta, opciones = {}) {
  const cabeceras = { Authorization: 'Bearer ' + getToken() }

  if (opciones.body !== undefined) {
    cabeceras['Content-Type'] = 'application/json'
  }

  let respuesta
  try {
    respuesta = await fetch(ruta, {
      method: opciones.method || 'GET',
      headers: cabeceras,
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined
    })
  } catch {
    return { ok: false, status: 0, datos: 'No se pudo conectar con el servidor.' }
  }

  // Token vencido: limpiar sesión y volver al login
  if (respuesta.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('usuarioActivo')
    localStorage.removeItem('rolActivo')
    window.location.href = '/login'
    return { ok: false, status: 401, datos: '' }
  }

  const texto = await respuesta.text()
  let datos = texto
  try {
    datos = texto ? JSON.parse(texto) : null
  } catch {
    // La respuesta es texto simple
  }

  return { ok: respuesta.ok, status: respuesta.status, datos }
}

export function mensajeError(r) {
  if (typeof r.datos === 'string' && r.datos) return r.datos
  return 'No se pudo completar la operación (código ' + r.status + ').'
}

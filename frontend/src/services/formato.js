// Funciones de formato compartidas por las páginas (antes estaban en Js/app.js)

export function fmtFecha(iso) {
  if (!iso) return '—'
  const f = new Date(iso)
  if (isNaN(f)) return String(iso)
  const dos = n => String(n).padStart(2, '0')
  return dos(f.getDate()) + '/' + dos(f.getMonth() + 1) + '/' + f.getFullYear()
    + ' ' + dos(f.getHours()) + ':' + dos(f.getMinutes())
}

// Fecha de hoy (hora local) como yyyy-MM-dd, para el atributo min de los campos de fecha
export function hoyISO() {
  const h = new Date()
  const dos = n => String(n).padStart(2, '0')
  return h.getFullYear() + '-' + dos(h.getMonth() + 1) + '-' + dos(h.getDate())
}

// Fecha y hora actual como aaaa-mm-ddThh:mm, para el atributo min de datetime-local
export function ahoraParaCampo() {
  const a = new Date()
  a.setMinutes(a.getMinutes() - a.getTimezoneOffset())
  return a.toISOString().slice(0, 16)
}

// datetime-local necesita "aaaa-mm-ddThh:mm"
export const paraCampoFecha = iso => (iso ? iso.slice(0, 16) : '')

// Estados del equipo (tabla estado_equipo)
export const ESTADOS_EQUIPO = {
  1: { nombre: 'Disponible', clase: 'bg-success', icono: 'bi-check-circle-fill' },
  2: { nombre: 'En Préstamo', clase: 'bg-warning text-dark', icono: 'bi-clock-history' },
  3: { nombre: 'En Mantenimiento', clase: 'bg-info text-dark', icono: 'bi-tools' },
  4: { nombre: 'Bloqueado', clase: 'bg-danger', icono: 'bi-x-octagon-fill' }
}

export function nombreLaboratorio(catalogos, id) {
  const lab = catalogos.laboratorios.find(l => String(l.id) === String(id))
  return lab ? lab.codigo : (id == null ? '—' : 'Lab ' + id)
}

export function nombreCategoria(catalogos, id) {
  const cat = catalogos.categorias.find(c => String(c.id) === String(id))
  return cat ? cat.nombre : (id == null ? '—' : 'Cat. ' + id)
}

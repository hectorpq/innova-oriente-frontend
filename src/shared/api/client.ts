export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')
const TOKEN_KEY = 'innova.token'

export class ApiError extends Error {
  status: number
  rows?: { fila: number; error: string }[]
  constructor(status: number, message: string, rows?: { fila: number; error: string }[]) {
    super(message); this.status = status; this.rows = rows
  }
}

export const storedToken = () => localStorage.getItem(TOKEN_KEY)
export const saveToken = (token: string | null) => token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY)

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  const token = storedToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, { ...options, headers })
  if (response.status === 401 && token) window.dispatchEvent(new Event('innova:unauthorized'))
  if (response.ok && (options.method || 'GET').toUpperCase() !== 'GET') window.dispatchEvent(new Event('innova:data-changed'))
  if (response.status === 204) return undefined as T
  const type = response.headers.get('content-type') || ''
  if (!response.ok) {
    let data: any = {}
    try { data = type.includes('json') ? await response.json() : { detail: await response.text() } } catch { /* empty error body */ }
    const message = typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? [...new Set(data.detail.map(validationMessage))].join(' ') : `Error ${response.status}`
    throw new ApiError(response.status, message, data.errores)
  }
  if (type.includes('application/json')) return response.json() as Promise<T>
  return response as T
}

const fieldNames: Record<string, string> = {
  monto: 'El monto', fecha_pago: 'La fecha del pago', medio: 'El medio de pago', referencia: 'La referencia',
  numero_documento: 'El número de documento', razon_social: 'La razón social', nombre_comercial: 'El nombre comercial',
  plazo_credito_dias: 'El plazo de crédito', plazo_entrega_dias: 'Los días de entrega', email: 'El correo', password: 'La contraseña',
  password_nueva: 'La nueva contraseña', password_actual: 'La contraseña actual', cantidad: 'La cantidad', precio_unitario: 'El precio unitario',
  costo_unitario: 'El costo unitario', stock_minimo: 'El stock mínimo', validez_dias: 'La validez', fecha_entrega_comprometida: 'La fecha de entrega comprometida',
  fecha_entrega: 'La fecha de entrega', fecha_llegada: 'La fecha de llegada', linea: 'La dirección', ubigeo_codigo: 'El ubigeo', motivo: 'El motivo',
  nombre: 'El nombre', nombre_completo: 'El nombre completo', codigo: 'El código', sku: 'El SKU', precio_referencial: 'El precio referencial',
  valor: 'El valor', detalles: 'Los productos', lineas: 'Los productos', cliente_id: 'El cliente', proveedor_id: 'El proveedor', almacen_id: 'El almacén',
  peso_bruto_kg: 'El peso bruto', placa_vehiculo: 'La placa', transportista_documento: 'El documento del transportista', mensaje: 'El mensaje', telefono: 'El teléfono',
}
const fieldName = (loc: unknown[] = []) => { const key = [...loc].reverse().find(x => typeof x === 'string' && !['body', 'query', 'path'].includes(x)) as string | undefined; return key ? (fieldNames[key] || `El campo «${key.replace(/_/g, ' ')}»`) : 'Un dato' }
const looksSpanish = (text: string) => /[áéíóúñ¿]|\b(debe|deben|no|es|el|la|los|las|del|una?)\b/i.test(text)
function validationMessage(item: any): string {
  const f = fieldName(item?.loc); const c = item?.ctx || {}
  switch (item?.type) {
    case 'missing': return `${f} es obligatorio.`
    case 'greater_than': return `${f} debe ser mayor que ${c.gt}.`
    case 'greater_than_equal': return `${f} debe ser como mínimo ${c.ge}.`
    case 'less_than': return `${f} debe ser menor que ${c.lt}.`
    case 'less_than_equal': return `${f} no puede ser mayor que ${c.le}.`
    case 'string_too_short': return `${f} debe tener al menos ${c.min_length} caracteres.`
    case 'string_too_long': return `${f} no puede tener más de ${c.max_length} caracteres.`
    case 'too_short': return `${f} debe tener al menos ${c.min_length} elemento(s).`
    case 'string_pattern_mismatch': return `${f} no tiene un formato válido.`
    case 'int_parsing': case 'int_type': case 'float_parsing': case 'decimal_parsing': case 'decimal_type': case 'int_from_float': return `${f} debe ser un número válido.`
    case 'decimal_max_places': return `${f} tiene demasiados decimales.`
    case 'date_parsing': case 'date_from_datetime_parsing': case 'date_type': return `${f} debe ser una fecha válida.`
    case 'literal_error': case 'enum': return `${f} tiene un valor no permitido.`
    case 'value_error': { const msg = String(item.msg || '').replace(/^Value error,\s*/i, ''); if (looksSpanish(msg)) return msg; return /email/i.test(msg) ? `${f} no es un correo válido.` : `Revisa ${f.toLowerCase()}: el valor ingresado no es válido.` }
    default: return looksSpanish(item?.msg || '') ? item.msg : `Revisa ${f.toLowerCase()}: el valor ingresado no es válido.`
  }
}

export const get =<T = any>(path: string) => api<T>(path)
export const post = <T = any>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })
export const put = <T = any>(path: string, body: unknown) => api<T>(path, { method: 'PUT', body: JSON.stringify(body) })
export const patch = <T = any>(path: string, body: unknown) => api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
export const del = <T = any>(path: string) => api<T>(path, { method: 'DELETE' })
export const upload = <T = any>(path: string, file: File, extra: Record<string, string> = {}) => { const data = new FormData(); data.append('archivo', file); for (const [key, value] of Object.entries(extra)) data.append(key, value); return api<T>(path, { method: 'POST', body: data }) }

export async function download(path: string, filename?: string) {
  const response = await api<Response>(path)
  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') || ''
  const name = filename || disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'descarga'
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = href; a.download = name; a.click()
  URL.revokeObjectURL(href)
}


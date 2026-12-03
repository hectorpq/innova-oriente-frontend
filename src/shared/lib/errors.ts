import { ApiError } from '../api'

const STATE_LABELS: Record<string, string> = {
  BORRADOR: 'borrador', ENVIADA: 'enviada', ADJUDICADA: 'adjudicada', RECHAZADA: 'rechazada', ANULADA: 'anulada', ANULADO: 'anulado', VENCIDA: 'vencida',
  REGISTRADA: 'registrada', REGISTRADO: 'registrado', LISTA_DESPACHO: 'lista para despacho', DESPACHO_PARCIAL: 'con despacho parcial', ENTREGADA: 'entregada',
  PREPARADO: 'preparado', CONFIRMADO: 'confirmado', EMITIDA: 'emitida', RECIBIDA_PARCIAL: 'recibida parcialmente', RECIBIDA: 'recibida', CERRADA: 'cerrada',
  PENDIENTE: 'pendiente', APROBADO: 'aprobado', RECHAZADO: 'rechazado', FACTURA: 'factura', BOLETA: 'boleta',
}

/** Convierte códigos internos de estado (LISTA_DESPACHO) en texto legible dentro de un mensaje del servidor. */
function readable(message: string) {
  return message.replace(/\b[A-Z]{3,}(?:_[A-Z]+)*\b/g, code => STATE_LABELS[code] ?? code)
}

/** Mensajes de base de datos (restricciones, llaves) que no deben llegar tal cual al usuario. */
function isTechnical(message: string) {
  return /viola|restricci[oó]n|llave|violates|constraint|duplicate key|foreign key|null value|syntax|relation|column|traceback|internal server error|error interno de base de datos/i.test(message)
}

export function errorText(error: unknown) {
  if (error instanceof ApiError) {
    const msg = (error.message || '').trim()
    if (error.status === 401) return 'Correo o contraseña incorrectos, o tu sesión expiró. Vuelve a iniciar sesión.'
    if (error.status === 403) return msg && !/^(Tu rol no tiene permiso|Not authenticated|Forbidden|error 403)/i.test(msg) ? readable(msg) : 'Tu usuario no tiene permiso para realizar esta acción.'
    if (error.status === 404) return !msg || /not found|^error 404$/i.test(msg) ? 'El registro solicitado no existe o fue eliminado.' : readable(msg)
    if (error.status === 413) return 'El archivo es demasiado grande.'
    if (error.status === 423) return msg && !/^error 423$/i.test(msg) ? readable(msg) : 'Cuenta bloqueada. Solicita el desbloqueo a Sistemas.'
    if (error.status === 429) return 'Hiciste demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.'
    if (error.status >= 500) return 'Ocurrió un problema en el servidor y la operación no se guardó. Inténtalo nuevamente; si se repite, avisa a Sistemas.'
    if (isTechnical(msg)) return error.status === 409 ? 'No se pudo guardar porque ya existe un registro con esos datos o hay información relacionada que lo impide.' : 'No se pudo guardar. Revisa los datos ingresados.'
    if (error.status === 422 && error.rows?.length) return `${readable(msg)}\n${error.rows.map(x => `Fila ${x.fila}: ${readable(x.error)}`).join('\n')}`
    if (!msg || /^error \d+$/i.test(msg)) return 'No se pudo completar la operación. Revisa los datos e inténtalo de nuevo.'
    return readable(msg)
  }
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) return 'No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.'
  return error instanceof Error ? error.message : 'Ocurrió un error de conexión.'
}

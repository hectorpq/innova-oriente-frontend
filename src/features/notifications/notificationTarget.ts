import { get } from '../../shared/api'

/** Estado que se envía a la página del módulo al abrir una notificación. */
export type NotificationNavigation = {
  path: string
  state: { searchQuery?: string; openCreate?: Record<string, string>; notice?: string }
}

const list = async (path: string): Promise<any[]> => { const r = await get<any>(path); return Array.isArray(r) ? r : r?.items || [] }
const STATE: Record<string, string> = { REGISTRADA: 'registrado, pendiente de aprobación', LISTA_DESPACHO: 'listo para despacho', DESPACHO_PARCIAL: 'despachado parcialmente', ENTREGADA: 'entregado', ANULADA: 'anulado', BORRADOR: 'en borrador', EMITIDA: 'emitida', RECIBIDA_PARCIAL: 'recibida parcialmente', RECIBIDA: 'recibida', CERRADA: 'cerrada' }
const stateText = (estado: string) => STATE[estado] || estado.replaceAll('_', ' ').toLowerCase()
const docNumber = (n: any) => String(`${n?.titulo || ''} ${n?.mensaje || ''}`.match(/\b(?:OV|OC|COT|DES|REC)-\d{4}-\d+\b/)?.[0] || '')

/**
 * Decide a dónde llevar al usuario según el motivo de la notificación y el estado ACTUAL del documento:
 * si la tarea sigue pendiente abre directamente el formulario para resolverla; si ya fue atendida,
 * muestra el registro y explica por qué.
 */
export async function notificationTarget(n: any, permissions: Set<string>): Promise<NotificationNavigation | null> {
  const id = n?.entidad_id != null ? String(n.entidad_id) : ''
  const numero = docNumber(n)
  const can = (p: string) => permissions.has(p)

  if (n?.entidad === 'orden_venta' && id) {
    let pedido: any = null
    try { pedido = await get<any>(`/pedidos/${id}`) } catch { /* sin acceso o eliminado: se usa solo el número */ }
    const num = pedido?.numero || numero
    const estado = String(pedido?.estado || '')
    const search = { searchQuery: num }
    if (estado === 'REGISTRADA' && can('pedidos.aprobar')) return { path: '/pedidos', state: { ...search, notice: `El pedido ${num} espera tu aprobación. Usa el botón «Aprobar».` } }
    if (['LISTA_DESPACHO', 'DESPACHO_PARCIAL'].includes(estado) && can('despachos.gestionar')) {
      let preparado: any = null
      try { preparado = (await list('/despachos?estado=PREPARADO')).find((d: any) => d.pedido_numero === num) } catch { }
      if (preparado) return { path: '/despachos', state: { searchQuery: preparado.numero, notice: `El despacho ${preparado.numero} del pedido ${num} ya está preparado. Confírmalo cuando salga la mercadería.` } }
      return { path: '/despachos', state: { openCreate: { orden_venta_id: id }, notice: `Prepara el despacho del pedido ${num}.` } }
    }
    if (estado === 'ENTREGADA' && can('comprobantes.registrar')) {
      let pendiente = false
      try { pendiente = (await list('/comprobantes/pendientes')).some((x: any) => String(x.orden_venta_id) === id) } catch { }
      if (pendiente) return { path: '/comprobantes', state: { openCreate: { orden_venta_id: id }, notice: `Registra el comprobante del pedido ${num}.` } }
      return { path: '/comprobantes', state: { searchQuery: pedido?.cliente || '', notice: `El pedido ${num} ya tiene su comprobante registrado.` } }
    }
    if (can('pedidos.ver')) {
      const done = estado ? `El pedido ${num} ya no requiere acción tuya: está ${stateText(estado)}.` : undefined
      return { path: '/pedidos', state: { ...search, notice: done } }
    }
  }

  if (n?.entidad === 'orden_compra' && id) {
    let oc: any = null
    try { oc = await get<any>(`/ordenes-compra/${id}`) } catch { }
    const num = oc?.numero || numero
    const estado = String(oc?.estado || '')
    if (['EMITIDA', 'RECIBIDA_PARCIAL'].includes(estado) && can('recepciones.gestionar')) {
      let borrador: any = null
      try { borrador = (await list('/recepciones')).find((r: any) => r.orden_compra_numero === num && r.estado === 'BORRADOR') } catch { }
      if (borrador) return { path: '/recepciones', state: { searchQuery: borrador.numero, notice: `La recepción ${borrador.numero} de la orden ${num} está registrada. Confirma el ingreso para sumar el stock.` } }
      return { path: '/recepciones', state: { openCreate: { orden_compra_id: id }, notice: `Registra la llegada de la orden de compra ${num}.` } }
    }
    if (can('compras.ver')) return { path: '/compras', state: { searchQuery: num, notice: estado ? `La orden ${num} ya fue atendida: está ${stateText(estado)}.` : undefined } }
  }

  return null
}

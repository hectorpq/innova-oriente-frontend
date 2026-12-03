// Avisos que ve el usuario al crear registros o ejecutar acciones. Español claro, con el número del documento cuando existe.

const docNumber = (result: any) => result?.numero_completo || result?.numero || result?.sku || result?.codigo || ''
const withNumber = (text: string, result: any) => { const n = docNumber(result); return n ? `${text} · ${n}` : text }

const created: Record<string, string> = {
  clientes: 'Cliente registrado correctamente.',
  proveedores: 'Proveedor registrado correctamente.',
  catalogo: 'Producto registrado correctamente.',
  marcas: 'Marca registrada correctamente.',
  categorias: 'Categoría registrada correctamente.',
  unidades: 'Unidad de medida registrada correctamente.',
  almacenes: 'Almacén registrado correctamente.',
  cotizaciones: 'Cotización guardada como borrador.',
  despachos: 'Despacho preparado. Ya puedes confirmarlo cuando salga la mercadería.',
  compras: 'Orden de compra creada como borrador.',
  recepciones: 'Recepción registrada. Confírmala para sumar las unidades al inventario.',
  comprobantes: 'Comprobante registrado correctamente.',
  ajustes: 'Ajuste registrado. Queda pendiente de aprobación por otra persona.',
  usuarios: 'Usuario creado. Deberá cambiar su contraseña en el primer ingreso.',
  evaluaciones: 'Evaluación del proveedor registrada.',
}

export function createdMessage(moduleId: string, result: any) {
  return withNumber(created[moduleId] || 'Registro guardado correctamente.', result)
}

export function actionMessage(moduleId: string, action: { label: string; suffix: string; method?: string; softDelete?: boolean; userAccess?: string }, result: any) {
  const s = action.suffix
  if (action.softDelete) return 'Registro desactivado. Ya no estará disponible para nuevas operaciones.'
  if (action.userAccess === 'block') return 'Acceso bloqueado. El usuario ya no podrá iniciar sesión.'
  if (action.userAccess === 'activate') return 'Acceso reactivado. El usuario ya puede iniciar sesión.'
  if (moduleId === 'cotizaciones') {
    if (s === '/enviar') return withNumber('Cotización marcada como enviada al cliente.', result)
    if (s === '/adjudicar') return result?.orden_venta_numero || result?.pedido_numero ? `Cotización adjudicada. Se creó el pedido ${result.orden_venta_numero || result.pedido_numero}.` : 'Cotización adjudicada. Se creó el pedido y se avisó a Logística.'
    if (s === '/rechazar') return 'Cotización marcada como rechazada por el cliente.'
    if (s === '/anular') return 'Cotización anulada.'
  }
  if (moduleId === 'pedidos') { if (s === '/aprobar') return 'Pedido aprobado. Logística ya puede despacharlo.'; if (s === '/anular') return 'Pedido anulado.' }
  if (moduleId === 'despachos' && s === '/confirmar') return 'Despacho confirmado: se descontó el stock y se emitió la guía de remisión.'
  if (moduleId === 'recepciones' && s === '/confirmar') return 'Ingreso confirmado: las unidades recibidas se sumaron al inventario.'
  if (moduleId === 'compras') { if (s === '/aprobar') return 'Orden de compra aprobada.'; if (s === '/emitir') return 'Orden de compra emitida. Ya puedes enviarla al proveedor.'; if (s === '') return 'Costos de la orden de compra guardados.' }
  if (moduleId === 'cobranzas' && s === '/pagos') { const saldo = result?.saldo ?? result?.comprobante?.saldo; return saldo != null ? `Pago registrado. Saldo pendiente: S/ ${saldo}.` : 'Pago registrado correctamente.' }
  if (moduleId === 'comprobantes' && s === '/anular') return 'Comprobante anulado.'
  if (moduleId === 'ajustes') { if (s === '/aprobar') return 'Ajuste aprobado: el inventario fue actualizado.'; if (s === '/rechazar') return 'Ajuste rechazado. El inventario no cambió.' }
  if (moduleId === 'inventario') return 'Stock mínimo actualizado.'
  if (moduleId === 'parametros') return 'Parámetro actualizado.'
  if (moduleId === 'consultas') return 'Consulta marcada como atendida.'
  if (moduleId === 'usuarios') { if (s === '/desbloquear') return 'Usuario desbloqueado. Ya puede volver a intentar el ingreso.'; if (s === '/restablecer-password') return 'Contraseña restablecida. El usuario deberá cambiarla al ingresar.' }
  if (action.label === 'Editar' || action.method === 'PUT' || action.method === 'PATCH') return 'Cambios guardados correctamente.'
  return `${action.label}: operación realizada correctamente.`
}

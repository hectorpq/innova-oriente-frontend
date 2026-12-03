import { renderCell } from '../../shared/ui/RecordCell'

const labels: Record<string, string> = {
  numero: 'N.º de registro', estado: 'Estado', cliente: 'Cliente', proveedor: 'Proveedor',
  almacen: 'Almacén', almacen_id: 'ID de almacén', fecha_emision: 'Fecha de emisión', vence_el: 'Vence el',
  fecha_envio: 'Fecha y hora de envío', fecha_adjudicacion: 'Fecha de adjudicación',
  fecha_aprobacion: 'Fecha y hora de aprobación', fecha_entrega_comprometida: 'Entrega comprometida',
  fecha_entrega_estimada: 'Entrega estimada', fecha_entrega: 'Fecha real de entrega',
  fecha_inicio_traslado: 'Inicio de traslado', fecha_confirmacion: 'Fecha y hora de confirmación',
  fecha_llegada: 'Fecha de llegada', fecha_resolucion: 'Fecha y hora de resolución', factura_proveedor_numero: 'Factura del proveedor',
  observacion: 'Observación', condiciones_entrega: 'Condiciones de entrega',
  condiciones_pago: 'Condiciones de pago', condiciones: 'Condiciones',
  subtotal: 'Subtotal', igv: 'IGV', total: 'Total', moneda: 'Moneda',
  elaborado_por: 'Elaborado por', motivo_rechazo: 'Motivo del rechazo', aprobado_por: 'Aprobado por',
}

const summaryKeys = Object.keys(labels)

export function RecordDetail({ record }: { record: any }) {
  const lines: any[] = record.detalles || record.lineas || []
  const summary = summaryKeys.filter(key => record[key] !== null && record[key] !== undefined && record[key] !== '')
  const hasAnyLineData = lines.some(line => line.producto || line.sku || line.producto_id)

  return <div className="record-detail">
    {summary.length > 0 && <div className="record-detail-summary">{summary.map(key => {
      const kind = key.startsWith('fecha_') ? (String(record[key]).includes('T') ? 'datetime' : 'date') : ['subtotal', 'igv', 'total'].includes(key) ? 'money' : key === 'estado' ? 'status' : undefined
      return <div className="record-detail-field" key={key}><small>{labels[key]}</small><span>{renderCell(record[key], kind)}</span></div>
    })}</div>}
    {hasAnyLineData && <div className="record-detail-lines"><h3>Productos y cantidades</h3><div className="table-scroll"><table><thead><tr><th>SKU</th><th>Producto y detalle</th><th>Unidad</th><th>Cantidad</th><th>Disponible / pendiente</th><th>Precio o costo</th><th>Importe</th></tr></thead><tbody>{lines.map((line, index) => {
      const quantity = line.cantidad ?? line.cantidad_recibida
      const balance = line.stock_disponible ?? line.pendiente ?? line.recibido ?? line.despachado
      const amount = line.precio_unitario ?? line.costo_unitario
      return <tr key={line.id ?? index}><td>{line.sku || '—'}</td><td><b>{line.producto || 'Producto'}</b>{(line.especificacion || line.observacion || line.descripcion) && <small className="record-detail-note">{line.especificacion || line.observacion || line.descripcion}</small>}</td><td>{line.unidad || '—'}</td><td>{renderCell(quantity)}</td><td>{renderCell(balance)}</td><td>{amount == null ? '—' : renderCell(amount, 'money')}</td><td>{line.importe == null ? '—' : renderCell(line.importe, 'money')}</td></tr>
    })}</tbody></table></div></div>}
    {!hasAnyLineData && <p className="record-detail-note">Este registro no tiene líneas de producto detalladas.</p>}
  </div>
}

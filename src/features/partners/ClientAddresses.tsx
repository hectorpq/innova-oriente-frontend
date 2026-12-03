import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { MapPin, Pencil, Plus } from 'lucide-react'
import { get, post, put } from '../../shared/api'
import { errorText } from '../../shared/lib/errors'

type Address = { id: number; tipo: 'FISCAL' | 'ENTREGA' | 'ALMACEN'; linea: string; referencia?: string | null; ubigeo_codigo?: string | null }
type Draft = { tipo: string; linea: string; referencia: string; ubigeo_codigo: string }
const emptyDraft: Draft = { tipo: 'ENTREGA', linea: '', referencia: '', ubigeo_codigo: '' }
const typeLabel = (tipo: string) => tipo === 'FISCAL' ? 'Fiscal' : tipo === 'ENTREGA' ? 'Entrega' : 'Almacén'

/** Lista y registra las direcciones (fiscal y de entrega) de un cliente; se usan como destino de la guía de remisión. */
export function ClientAddresses({ clientId, canEdit, flash }: { clientId: number; canEdit: boolean; flash: (text: string, kind?: 'success' | 'error') => void }) {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [busy, setBusy] = useState(false)

  async function load() {
    setLoading(true); setError('')
    try { const client = await get<any>(`/clientes/${clientId}`); setAddresses(client.direcciones || []) } catch (e) { setError(errorText(e)) } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [clientId])

  function startNew() { setDraft({ ...emptyDraft, tipo: addresses.some(a => a.tipo === 'FISCAL') ? 'ENTREGA' : 'FISCAL' }); setEditing('new') }
  function startEdit(a: Address) { setDraft({ tipo: a.tipo, linea: a.linea, referencia: a.referencia || '', ubigeo_codigo: a.ubigeo_codigo || '' }); setEditing(a.id) }

  async function save(e: FormEvent) {
    e.preventDefault()
    const linea = draft.linea.trim()
    if (linea.length < 3) { flash('Escribe la dirección completa (mínimo 3 caracteres).', 'error'); return }
    if (draft.ubigeo_codigo && !/^\d{6}$/.test(draft.ubigeo_codigo)) { flash('El ubigeo debe tener 6 dígitos, por ejemplo 170101.', 'error'); return }
    const body = { tipo: draft.tipo, linea, referencia: draft.referencia.trim() || null, ubigeo_codigo: draft.ubigeo_codigo || null }
    setBusy(true)
    try {
      if (editing === 'new') await post(`/organizaciones/${clientId}/direcciones`, body); else await put(`/direcciones/${editing}`, body)
      flash(editing === 'new' ? 'Dirección agregada. Ya puede usarse en la guía de remisión.' : 'Dirección actualizada.')
      setEditing(null); await load()
    } catch (err) { flash(errorText(err), 'error') } finally { setBusy(false) }
  }

  return <div className="record-form client-addresses">
    {loading ? <div className="record-detail-loading">Cargando direcciones…</div> : error ? <div className="alert alert-error">{error}</div> : <>
      {addresses.length === 0 && <div className="info-banner"><span className="banner-symbol">!</span><span><b>Este cliente no tiene direcciones.</b> Registra al menos la dirección fiscal o de entrega para poder emitir la guía de remisión.</span></div>}
      {addresses.length > 0 && <div className="table-scroll"><table><thead><tr><th>Tipo</th><th>Dirección</th><th>Referencia</th><th>Ubigeo</th>{canEdit && <th className="actions-head">Acciones</th>}</tr></thead><tbody>{addresses.map(a => <tr key={a.id}><td><MapPin size={13} /> {typeLabel(a.tipo)}</td><td>{a.linea}</td><td>{a.referencia || '—'}</td><td>{a.ubigeo_codigo || '—'}</td>{canEdit && <td><div className="row-actions"><button type="button" className="table-action" onClick={() => startEdit(a)}><Pencil size={13} /><span>Editar</span></button></div></td>}</tr>)}</tbody></table></div>}
      {canEdit && editing === null && <div className="modal-actions"><button type="button" className="button button-primary" onClick={startNew}><Plus size={15} /> Agregar dirección</button></div>}
      {canEdit && editing !== null && <form onSubmit={save}>
        <div className="form-grid">
          <label className="field-label">Tipo<i>*</i><select value={draft.tipo} onChange={e => setDraft({ ...draft, tipo: e.target.value })}><option value="FISCAL">Fiscal</option><option value="ENTREGA">Entrega</option></select></label>
          <label className="field-label">Dirección<i>*</i><input required minLength={3} maxLength={250} value={draft.linea} onChange={e => setDraft({ ...draft, linea: e.target.value })} placeholder="Ejemplo: Av. León Velarde 123, Puerto Maldonado" /></label>
          <label className="field-label">Referencia<input maxLength={250} value={draft.referencia} onChange={e => setDraft({ ...draft, referencia: e.target.value })} placeholder="Opcional; ejemplo: frente a la plaza" /></label>
          <label className="field-label">Ubigeo<input inputMode="numeric" maxLength={6} value={draft.ubigeo_codigo} onChange={e => setDraft({ ...draft, ubigeo_codigo: e.target.value.replace(/\D/g, '') })} placeholder="Opcional; 6 dígitos" /></label>
        </div>
        <div className="modal-actions"><button type="button" className="button button-light" onClick={() => setEditing(null)}>Cancelar</button><button className="button button-primary" disabled={busy}>{busy ? <><span className="spinner" /> Guardando</> : 'Guardar dirección'}</button></div>
      </form>}
    </>}
  </div>
}

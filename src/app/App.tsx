import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, CircleHelp, Command, LogOut, Menu, X } from 'lucide-react'
import { get, post } from '../shared/api'
import { navGroups, moduleById } from '../features/registry'
import { Login, ChangePassword } from '../features/auth/AuthPages'
import { GlobalSearch } from '../features/portal/GlobalSearch'
import { Dashboard } from '../features/dashboard/DashboardPage'
import { ModuleRoute } from '../features/records/RecordModulePage'
import PublicCatalog from '../features/web/PublicCatalog'
import { NotificationPanel } from '../shared/ui/NotificationPanel'
import { initials } from '../shared/lib/strings'
import { errorText } from '../shared/lib/errors'
import { useSession } from '../features/auth/useSession'
import { useWorkflowBadges } from '../features/notifications/useWorkflowBadges'
import { notificationTarget } from '../features/notifications/notificationTarget'

export default function App() {
  const { user, checking, signIn, refreshUser, signOut } = useSession()
  const [mobileNav, setMobileNav] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => { const closeLogoutDialog = () => setLogoutOpen(false); window.addEventListener('innova:unauthorized', closeLogoutDialog); return () => window.removeEventListener('innova:unauthorized', closeLogoutDialog) }, [])
  useEffect(() => { setMobileNav(false) }, [location.pathname])
  const flash = (text: string, kind: 'success' | 'error' = 'success') => { setNotice({ text, kind }); window.setTimeout(() => setNotice(null), 4500) }
  const permissions = useMemo(() => new Set(user?.permisos || []), [user])
  const badgePermissions = useMemo(() => user?.debe_cambiar_password ? new Set<string>() : permissions, [user, permissions])
  const workflowBadges = useWorkflowBadges(badgePermissions)
  useEffect(() => {
    if (!user || user.debe_cambiar_password) return
    const loadUnread = () => get<any[]>('/notificaciones?no_leidas=true').then(setNotifications).catch(() => { })
    void loadUnread()
    const interval = window.setInterval(loadUnread, 60_000)
    window.addEventListener('focus', loadUnread)
    window.addEventListener('innova:data-changed', loadUnread)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', loadUnread); window.removeEventListener('innova:data-changed', loadUnread) }
  }, [user])
  async function logout() { setLogoutOpen(false); await signOut(); flash('Sesión cerrada') }
  if (location.pathname === '/web') return <PublicCatalog />
  if (checking) return <div className="boot"><span className="brand-mark">I</span><span>Preparando tu espacio…</span></div>
  if (!user) return <Login onLogin={u => { setLogoutOpen(false); signIn(u) }} />
  if (user.debe_cambiar_password) return <ChangePassword user={user} onDone={() => refreshUser(user)} onSignOut={() => { void signOut() }} />
  return <div className="app-shell">
    {mobileNav && <button className="scrim" aria-label="Cerrar menú" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark">I</span><div><b>innova</b><small>ORIENTE · GESTIÓN</small></div><button className="icon-button mobile-close" onClick={() => setMobileNav(false)}><X size={18} /></button></div>
      <button className="workspace-switch"><span className="company-avatar">IO</span><span className="workspace-copy"><b>Innova Oriente S.A.C.</b><small>Espacio de trabajo</small></span><ChevronDown size={15} /></button>
      <div className="nav-scroll">
        {navGroups.map(group => {
          const entries = group.ids.map(id => id === 'dashboard' ? { id, title: 'Dashboard', permission: 'dashboard.ver' } : moduleById(id)).filter(Boolean) as { id: string; title: string; permission: string }[]
          const visible = entries.filter(x => permissions.has(x.permission))
          if (!visible.length) return null
          return <section className="nav-group" key={group.label}><div className="nav-heading">{group.label}</div>{visible.map(entry => { const mod = moduleById(entry.id); const Icon = mod?.icon || Command; const badge = workflowBadges[entry.id] || 0; return <Link className={`nav-link ${location.pathname === (entry.id === 'dashboard' ? '/' : `/${entry.id}`) ? 'active' : ''}`} key={entry.id} to={entry.id === 'dashboard' ? '/' : `/${entry.id}`}><Icon size={17} /><span>{entry.title}</span>{badge > 0 && <span className="nav-badge" aria-label={`${badge} pendientes`}>{badge > 99 ? '99+' : badge}</span>}</Link> })}</section>
        })}
      </div>
      <div className="sidebar-bottom"><div className="support-card"><div className="support-icon"><CircleHelp size={17} /></div><div><b>¿Necesitas ayuda?</b><small>Consulta la guía de uso</small></div><ChevronDown size={14} /></div><div className="user-mini"><span className="avatar">{initials(user.nombre_completo)}</span><div className="user-copy"><b>{user.nombre_completo}</b><small>{user.roles.join(' · ') || 'Usuario'}</small></div><button className="icon-button" title="Cerrar sesión" aria-expanded={logoutOpen} onClick={() => setLogoutOpen(true)}><LogOut size={17} /></button></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button><div className="crumb"><span>Innova Oriente</span><span className="crumb-slash">/</span><b>{location.pathname === '/' ? 'Dashboard' : moduleById(location.pathname.slice(1))?.title || 'Portal'}</b></div><div className="top-actions"><GlobalSearch permissions={permissions} onNavigate={(path, state) => { navigate(path, { state }); }} /><div className="notif-wrap"><button className="icon-button notification-button" title={`${notifications.length} notificaciones sin leer`} onClick={() => setNotifOpen(!notifOpen)}><Bell size={18} />{notifications.length > 0 && <span className="notification-badge">{notifications.length > 99 ? '99+' : notifications.length}</span>}</button>{notifOpen && <NotificationPanel items={notifications} onOpen={async n => { try { await post(`/notificaciones/${n.id}/leer`); setNotifications(x => x.filter(item => item.id !== n.id)) } catch (e) { flash(errorText(e), 'error') } const target = await notificationTarget(n, permissions).catch(() => null); if (target) navigate(target.path, { state: target.state }); else flash(n.mensaje || n.titulo) }} onReadAll={async () => { try { await post('/notificaciones/leer-todas'); setNotifications([]) } catch (e) { flash(errorText(e), 'error') } }} onClose={() => setNotifOpen(false)} />}</div><span className="top-divider" /><button className="top-profile" onClick={() => flash(`${user.email} · sesión activa`)}><span className="avatar avatar-small">{initials(user.nombre_completo)}</span><ChevronDown size={14} /></button></div></header>
      <div className="page-wrap"><Routes><Route path="/" element={<Dashboard permissions={permissions} />} /><Route path="/:moduleId" element={<ModuleRoute permissions={permissions} userId={user.id} flash={flash} />} /><Route path="*" element={<div className="empty-state"><b>Esta sección no está disponible</b><Link to="/">Volver al dashboard</Link></div>} /></Routes></div>
    </main>
    {logoutOpen && <div className="logout-confirm-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setLogoutOpen(false) }}><section className="logout-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-title"><div className="logout-dialog-icon"><LogOut size={22} /></div><h2 id="logout-title">¿Quieres cerrar sesión?</h2><p>Tu sesión actual se cerrará y tendrás que volver a iniciar sesión para entrar al portal.</p><div className="logout-dialog-actions"><button className="button button-light" onClick={() => setLogoutOpen(false)}>Cancelar</button><button className="button logout-dialog-exit" onClick={logout}>Cerrar sesión</button></div></section></div>}{notice && <div className={`toast toast-${notice.kind}`}><span className="toast-dot" />{notice.text}<button onClick={() => setNotice(null)}><X size={15} /></button></div>}
  </div>
}

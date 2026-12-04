import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowDown, ArrowLeft, ArrowRight, Bell, Check, CheckCircle2, ChevronDown, CircleHelp,
  Clock3, Filter, LayoutDashboard, LifeBuoy, LogOut, Menu, Plus, Search, ShieldCheck,
  Ticket as TicketIcon, Trash2, UserRound, X,
} from 'lucide-react'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/auth'
import api, { getErrorMessage, unwrapList } from './lib/api'

const ToastContext = createContext(() => {})
const CURRENT_YEAR = new Date().getFullYear()

function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
    window.setTimeout(() => setToast(null), 4200)
  }, [])
  return (
    <ToastContext.Provider value={notify}>
      {children}
      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.type === 'success' ? <CheckCircle2 size={19} /> : <CircleHelp size={19} />}
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button>
        </div>
      )}
    </ToastContext.Provider>
  )
}

function useToast() {
  return useContext(ToastContext)
}

const STATUS_LABELS = {
  open: 'Open',
  'in-progress': 'In progress',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

function normalizeStatus(status = 'open') {
  return String(status).toLowerCase().replaceAll(' ', '-').replaceAll('_', '-')
}

function statusLabel(status) {
  return STATUS_LABELS[String(status || 'open').toLowerCase()] || STATUS_LABELS[normalizeStatus(status)] || 'Open'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

function PublicOnlyRoute() {
  const { user, isAdmin } = useAuth()
  return user ? <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace /> : <Outlet />
}

function AppLayout() {
  const { user, isAdmin, logout } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function signOut() {
    try {
      await logout()
      notify('You have signed out.')
    } catch (error) {
      notify(getErrorMessage(error, 'Could not contact the server. Your local session was cleared.'), 'error')
    }
    navigate('/login', { replace: true })
  }

  const displayName = user?.name || user?.fullName || user?.email?.split('@')[0] || 'Account'
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <Link className="brand" to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setMobileOpen(false)}>
          <span className="brand-mark"><LifeBuoy size={21} strokeWidth={2.2} /></span>
          <span>help<span className="brand-accent">desk</span></span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <Link className="nav-item" to={isAdmin ? '/admin' : '/dashboard'} onClick={() => setMobileOpen(false)}>
            <LayoutDashboard size={18} /> <span>{isAdmin ? 'Overview' : 'My tickets'}</span>
          </Link>
          {!isAdmin && <Link className="nav-item nav-new" to="/tickets/new" onClick={() => setMobileOpen(false)}><Plus size={18} /> <span>New ticket</span></Link>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={17} /></span><div><strong>Need a hand?</strong><small>Our team is here to help.</small></div></div>
          <div className="profile-block">
            <div className="avatar">{displayName.slice(0, 1).toUpperCase()}</div>
            <div className="profile-copy"><strong>{displayName}</strong><small>{isAdmin ? 'Administrator' : user?.email || 'Customer'}</small></div>
            <span className={`role-badge ${isAdmin ? 'role-admin' : ''}`}>{isAdmin ? 'Admin' : 'User'}</span>
            <button type="button" className="icon-button logout-button" title="Sign out" aria-label="Sign out" onClick={signOut}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <div className="main-panel">
        <header className="topbar">
          <button type="button" className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={21} /></button>
          <div className="breadcrumb"><span>Workspace</span><ArrowRight size={14} /><strong>{isAdmin ? 'Admin overview' : 'Support center'}</strong></div>
          <div className="topbar-actions"><span className="secure-label"><ShieldCheck size={16} /> Secure support</span><button type="button" className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button></div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}

function AuthLayout() {
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link className="brand brand-light" to="/login"><span className="brand-mark"><LifeBuoy size={21} /></span><span>help<span className="brand-accent">desk</span></span></Link>
        <div className="visual-content">
          <div className="visual-kicker"><span /> SUPPORT, WITHOUT THE RUNAROUND</div>
          <h1>Good support<br />starts with <em>being heard.</em></h1>
          <p>One place to ask for help, keep track of every update, and get back to what matters.</p>
          <div className="visual-card">
            <div className="visual-card-icon"><Check size={18} /></div>
            <div><strong>We’ll keep you in the loop</strong><span>Follow your request from first reply to resolution.</span></div>
            <div className="mini-avatars"><i>J</i><i>A</i><i>M</i><span>+</span></div>
          </div>
        </div>
        <div className="auth-visual-footer"><span>Thoughtful help. Clear answers.</span><span>© {CURRENT_YEAR} Helpdesk</span></div>
      </section>
      <section className="auth-form-side"><Outlet /></section>
    </main>
  )
}

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notify = useToast()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
    setServerError('')
  }

  function fillDemo(account = 'user') {
    const demo = isRegister
      ? { email: 'new.customer@example.com', password: 'Demo12345!' }
      : account === 'admin'
      ? { email: 'admin@example.com', password: 'Admin@123' }
      : { email: 'user1@example.com', password: 'User@123' }
    setValues({ name: isRegister ? 'Demo Customer' : '', ...demo, confirmPassword: demo.password })
    setErrors({})
    setServerError('')
  }

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (isRegister && values.name.trim().length < 2) nextErrors.name = 'Enter your name (at least 2 characters).'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (values.password.length < 6) nextErrors.password = 'Use at least 6 characters.'
    if (isRegister && values.password !== values.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setLoading(true)
    setServerError('')
    try {
      const currentUser = isRegister
        ? await register({ name: values.name.trim(), email: values.email.trim(), password: values.password })
        : await login({ email: values.email.trim(), password: values.password })
      notify(isRegister ? 'Your account is ready. Welcome!' : 'Welcome back!')
      const isAdmin = ['admin', 'administrator'].includes(String(currentUser?.role || '').toLowerCase())
      navigate(location.state?.from?.pathname || (isAdmin ? '/admin' : '/dashboard'), { replace: true })
    } catch (error) {
      setServerError(getErrorMessage(error, 'We couldn’t sign you in. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-form-wrap">
      <div className="mobile-auth-brand"><Link className="brand" to="/login"><span className="brand-mark"><LifeBuoy size={21} /></span><span>help<span className="brand-accent">desk</span></span></Link></div>
      <div className="auth-heading">
        <span className="eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
        <h2>{isRegister ? 'Create your account' : 'Sign in to your account'}</h2>
        <p>{isRegister ? 'A better support experience is just a few details away.' : 'Your support requests are right where you left them.'}</p>
      </div>
      {serverError && <div className="inline-alert" role="alert"><CircleHelp size={18} /><span>{serverError}</span></div>}
      <form className="auth-form" onSubmit={submit} noValidate>
        {isRegister && <FormField id="name" label="Full name" value={values.name} onChange={update} error={errors.name} placeholder="Jordan Lee" autoComplete="name" />}
        <FormField id="email" label="Email address" type="email" value={values.email} onChange={update} error={errors.email} placeholder="you@company.com" autoComplete="email" />
        <FormField id="password" label="Password" type="password" value={values.password} onChange={update} error={errors.password} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} autoComplete={isRegister ? 'new-password' : 'current-password'} />
        {isRegister && <FormField id="confirmPassword" label="Confirm password" type="password" value={values.confirmPassword} onChange={update} error={errors.confirmPassword} placeholder="Enter your password again" autoComplete="new-password" />}
        {!isRegister && <div className="form-meta"><label className="check-label"><input type="checkbox" /> <span>Remember me</span></label><span className="muted-note">Need a password reset? Contact support.</span></div>}
        <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? <span className="spinner" /> : null}{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
      </form>
      <div className="demo-area"><span className="demo-divider"><i /> or try a demo <i /></span><div className={`demo-buttons ${isRegister ? 'single' : ''}`}><button type="button" className="button button-demo" onClick={() => fillDemo('user')}><UserRound size={16} /> {isRegister ? 'Fill sample details' : 'Fill user demo'}</button>{!isRegister && <button type="button" className="button button-demo" onClick={() => fillDemo('admin')}><ShieldCheck size={16} /> Fill admin demo</button>}</div><small>{isRegister ? 'Example details only; choose your own email and password.' : 'Demo credentials are prefilled only for a local seeded account.'}</small></div>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to helpdesk?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
      <div className="auth-terms">By continuing, you agree to our <a href="mailto:support@example.com">Terms of Service</a> and <a href="mailto:support@example.com">Privacy Policy</a>.</div>
    </div>
  )
}

function FormField({ id, label, type = 'text', value, onChange, error, placeholder, autoComplete }) {
  return (
    <div className={`field ${error ? 'field-invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  )
}

function Loading({ label = 'Loading your workspace…' }) {
  return <div className="loading-state"><span className="spinner spinner-dark" /><span>{label}</span></div>
}

function ErrorState({ message, onRetry }) {
  return <div className="state-card error-state"><div className="state-icon error-icon"><CircleHelp size={22} /></div><h3>We couldn’t load this right now</h3><p>{message}</p><button className="button button-outline" type="button" onClick={onRetry}>Try again</button></div>
}

function EmptyState({ admin = false }) {
  return (
    <div className="state-card empty-state">
      <div className="state-icon"><TicketIcon size={22} /></div>
      <h3>{admin ? 'No tickets match this view' : 'Nothing in your inbox yet'}</h3>
      <p>{admin ? 'Try changing your filters, or check back when a new request arrives.' : 'When you need a hand, create a ticket and our team will take it from there.'}</p>
      {!admin && <Link className="button button-primary" to="/tickets/new"><Plus size={17} /> Create a ticket</Link>}
    </div>
  )
}

function Dashboard() {
  const { isAdmin } = useAuth()
  const notify = useToast()
  const [tickets, setTickets] = useState([])
  const [summaryTickets, setSummaryTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [search, setSearch] = useState('')
  const [updatingTicketId, setUpdatingTicketId] = useState(null)
  const loadTickets = useCallback(async () => {
    try {
      const params = {}
      if (isAdmin && statusFilter) params.status = statusFilter
      if (isAdmin && priorityFilter) params.priority = priorityFilter
      if (isAdmin && search.trim()) params.search = search.trim()
      const filteredResponse = await api.get('/tickets', { params })
      const allResponse = isAdmin ? await api.get('/tickets') : filteredResponse
      const data = filteredResponse.data
      setTickets(unwrapList(data, 'tickets'))
      setSummaryTickets(unwrapList(allResponse.data, 'tickets'))
      setError('')
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load tickets.'))
    } finally {
      setLoading(false)
    }
  }, [isAdmin, priorityFilter, search, statusFilter])

  useEffect(() => { void Promise.resolve().then(loadTickets) }, [loadTickets])
  const retryTickets = useCallback(() => {
    setLoading(true)
    loadTickets()
  }, [loadTickets])
  const visibleTickets = useMemo(() => isAdmin ? tickets : tickets.filter((ticket) => {
    const matchesStatus = !statusFilter || normalizeStatus(ticket.status) === normalizeStatus(statusFilter)
    const text = `${ticket.subject || ticket.title || ''} ${ticket.description || ''} ${ticket._id || ticket.id || ''}`.toLowerCase()
    return matchesStatus && text.includes(search.toLowerCase())
  }), [isAdmin, tickets, statusFilter, search])
  const openCount = summaryTickets.filter((ticket) => normalizeStatus(ticket.status) === 'open').length
  const inProgressCount = summaryTickets.filter((ticket) => normalizeStatus(ticket.status) === 'in-progress').length
  const resolvedCount = summaryTickets.filter((ticket) => normalizeStatus(ticket.status) === 'resolved').length

  async function updateTicketStatus(ticketId, status) {
    setUpdatingTicketId(ticketId)
    try {
      await api.patch(`/tickets/${ticketId}/status`, { status })
      await loadTickets()
    } catch (requestError) {
      notify(getErrorMessage(requestError, 'Could not update ticket status.'), 'error')
    } finally {
      setUpdatingTicketId(null)
    }
  }
  function clearFilters() {
    setSearch('')
    setStatusFilter('')
    setPriorityFilter('')
  }

  return (
    <>
      <div className="page-heading-row">
        <div><span className="eyebrow">{isAdmin ? 'SUPPORT OPERATIONS' : 'YOUR SUPPORT SPACE'}</span><h1>{isAdmin ? 'Ticket overview' : 'My tickets'}</h1><p>{isAdmin ? 'Keep every conversation moving toward a clear answer.' : 'A clear view of every request and its latest update.'}</p></div>
        {!isAdmin && <Link className="button button-primary" to="/tickets/new"><Plus size={17} /> New ticket</Link>}
      </div>
      <section className={`stat-grid ${isAdmin ? 'stat-grid-admin' : ''}`} aria-label="Ticket summary">
        {isAdmin && <StatCard label="Total tickets" value={summaryTickets.length} icon={<TicketIcon size={18} />} tone="blue" />}
        {!isAdmin && <StatCard label="All tickets" value={summaryTickets.length} icon={<TicketIcon size={18} />} tone="blue" />}
        <StatCard label="Open" value={openCount} icon={<Clock3 size={18} />} tone="amber" />
        <StatCard label="In progress" value={inProgressCount} icon={<Clock3 size={18} />} tone="blue" />
        <StatCard label="Resolved" value={resolvedCount} icon={<CheckCircle2 size={18} />} tone="green" />
      </section>
      <section className="content-card">
        <div className="list-toolbar">
          <div><h2>{isAdmin ? 'All requests' : 'Your requests'}</h2><p>{isAdmin ? 'Review and manage incoming support requests.' : `${tickets.length} ${tickets.length === 1 ? 'request' : 'requests'} in total`}</p></div>
          <div className="list-tools">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title" aria-label="Search tickets by title" /></label>
            {isAdmin ? (
              <>
                <label className="filter-field"><Filter size={15} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option></select><ChevronDown size={14} /></label>
                <label className="filter-field"><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter by priority"><option value="">All priorities</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select><ChevronDown size={14} /></label>
                <button type="button" className="button button-outline clear-filters" onClick={clearFilters}>Clear filters</button>
              </>
            ) : (
              <label className="filter-field"><Filter size={15} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option></select><ChevronDown size={14} /></label>
            )}
          </div>
        </div>
        {loading ? <Loading label="Loading tickets…" /> : error ? <ErrorState message={error} onRetry={retryTickets} /> : visibleTickets.length === 0 ? <EmptyState admin={isAdmin} /> : (
          <div className="ticket-list">
            {visibleTickets.map((ticket) => isAdmin
              ? <AdminTicketRow key={ticket.id} ticket={ticket} updating={updatingTicketId === ticket.id} onStatusChange={updateTicketStatus} />
              : <TicketRow key={ticket.id} ticket={ticket} />)}
          </div>
        )}
      </section>
    </>
  )
}

function StatCard({ label, value, icon, tone }) {
  return <div className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><span>{label}</span><strong>{value}</strong></div><ArrowDown className="stat-trend" size={16} /></div>
}

function TicketRow({ ticket }) {
  const id = ticket._id || ticket.id
  const title = ticket.subject || ticket.title || 'Untitled ticket'
  const status = normalizeStatus(ticket.status)
  return (
    <Link className="ticket-row" to={`/tickets/${id}`}>
      <span className="ticket-type-icon"><TicketIcon size={18} /></span>
      <span className="ticket-main"><strong>{title}</strong><span>#{String(id).slice(-7)} <i /> Updated {formatDate(ticket.updatedAt || ticket.updated_at || ticket.createdAt || ticket.created_at)}</span></span>
      <span className={`status-pill status-${status}`}>{statusLabel(ticket.status)}</span>
      <span className={`priority-mark priority-${String(ticket.priority || 'normal').toLowerCase()}`}>{ticket.priority || 'Normal'}</span>
      <ArrowRight size={17} className="row-arrow" />
    </Link>
  )
}

function AdminTicketRow({ ticket, updating, onStatusChange }) {
  return (
    <div className="ticket-row admin-ticket-row">
      <Link className="ticket-row-link" to={`/tickets/${ticket.id}`}>
        <span className="ticket-type-icon"><TicketIcon size={18} /></span>
        <span className="ticket-main"><strong>{ticket.title}</strong><span>#{ticket.id} <i /> {formatDate(ticket.createdAt)}</span></span>
        <span className="ticket-requester"><strong>{ticket.user?.name}</strong><small>{ticket.user?.email}</small></span>
        <span className={`priority-mark priority-${String(ticket.priority).toLowerCase()}`}>{ticket.priority}</span>
        <ArrowRight size={17} className="row-arrow" />
      </Link>
      <label className="admin-row-status">
        <span className="sr-only">Status for ticket #{ticket.id}</span>
        <select value={ticket.status} disabled={updating} onChange={(event) => onStatusChange(ticket.id, event.target.value)}>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        {updating && <span className="spinner spinner-dark" aria-label="Updating status" />}
      </label>
    </div>
  )
}

function TicketEditor({ edit = false }) {
  const { ticketId } = useParams()
  const navigate = useNavigate()
  const notify = useToast()
  const [values, setValues] = useState({ title: '', description: '', priority: 'medium' })
  const [loading, setLoading] = useState(edit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const loadTicket = useCallback(async () => {
    try {
      const { data } = await api.get(`/tickets/${ticketId}`)
      const ticket = data.ticket || data
      setValues({ title: ticket.subject || ticket.title || '', description: ticket.description || '', priority: String(ticket.priority || 'medium').toLowerCase() })
      setError('')
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load this ticket.'))
    } finally {
      setLoading(false)
    }
  }, [ticketId])

  useEffect(() => { if (edit) void Promise.resolve().then(loadTicket) }, [edit, loadTicket])

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setFieldErrors((current) => ({ ...current, [event.target.name]: '' }))
  }

  async function submit(event) {
    event.preventDefault()
    const errors = {}
    if (!values.title.trim()) errors.title = 'Enter a ticket title.'
    if (!values.description.trim()) errors.description = 'Describe the issue so we can help.'
    setFieldErrors(errors)
    if (Object.keys(errors).length) return
    setSaving(true)
    setError('')
    const payload = { title: values.title.trim(), description: values.description.trim(), priority: values.priority.toUpperCase() }
    try {
      const { data } = edit ? await api.put(`/tickets/${ticketId}`, payload) : await api.post('/tickets', payload)
      const saved = data.ticket || data
      const savedId = saved._id || saved.id || ticketId
      notify(edit ? 'Your ticket was updated.' : 'Your ticket was submitted.')
      navigate(`/tickets/${savedId}`, { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not save your ticket.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading label="Loading ticket…" />
  if (error && edit && !values.title) return <ErrorState message={error} onRetry={() => { setLoading(true); loadTicket() }} />

  return (
    <div className="form-page">
      <Link to={edit ? `/tickets/${ticketId}` : '/dashboard'} className="back-link"><ArrowLeft size={16} /> {edit ? 'Back to ticket' : 'Back to my tickets'}</Link>
      <div className="form-page-heading"><span className="eyebrow">{edit ? 'TICKET DETAILS' : 'WE’RE HERE TO HELP'}</span><h1>{edit ? 'Update your ticket' : 'Create a support ticket'}</h1><p>{edit ? 'Make changes to your request below.' : 'Tell us a little about what you need and we’ll get back to you.'}</p></div>
      {error && <div className="inline-alert" role="alert"><CircleHelp size={18} /><span>{error}</span></div>}
      <form className="ticket-form content-card" onSubmit={submit} noValidate>
        <FormField id="title" label="What do you need help with?" value={values.title} onChange={update} error={fieldErrors.title} placeholder="A short summary of your issue" />
        <div className={`field ${fieldErrors.description ? 'field-invalid' : ''}`}><label htmlFor="description">Describe the issue</label><textarea id="description" name="description" value={values.description} onChange={update} placeholder="Share any details that might help us resolve this faster…" rows={6} aria-invalid={Boolean(fieldErrors.description)} /><span className="field-hint">{fieldErrors.description || 'Please avoid including passwords or sensitive information.'}</span></div>
        <div className="field field-priority"><label htmlFor="priority">Priority</label><select id="priority" name="priority" value={values.priority} onChange={update}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
        <div className="form-actions"><Link className="button button-outline" to={edit ? `/tickets/${ticketId}` : '/dashboard'}>Cancel</Link><button className="button button-primary" type="submit" disabled={saving}>{saving ? <span className="spinner" /> : null}{saving ? 'Saving…' : edit ? 'Save changes' : 'Submit ticket'} <ArrowRight size={16} /></button></div>
      </form>
      <div className="privacy-note"><ShieldCheck size={16} /><span>Your information is shared only with the support team handling your request.</span></div>
    </div>
  )
}

function TicketDetail() {
  const { ticketId } = useParams()
  const { isAdmin } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(false)

  const loadTicket = useCallback(async () => {
    try {
      const { data } = await api.get(`/tickets/${ticketId}`)
      setTicket(data.ticket || data)
      setError('')
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load this ticket.'))
    } finally {
      setLoading(false)
    }
  }, [ticketId])

  useEffect(() => { void Promise.resolve().then(loadTicket) }, [loadTicket])
  const retryTicket = useCallback(() => {
    setLoading(true)
    loadTicket()
  }, [loadTicket])

  async function updateStatus(status) {
    setUpdating(true)
    setError('')
    try {
      const { data } = await api.patch(`/tickets/${ticketId}/status`, { status: status.toUpperCase().replaceAll('-', '_') })
      setTicket(data.ticket || data)
      notify(`Ticket marked ${statusLabel(status).toLowerCase()}.`)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update ticket status.'))
    } finally {
      setUpdating(false)
    }
  }

  async function deleteTicket() {
    if (!window.confirm('Delete this ticket? This action cannot be undone.')) return
    setUpdating(true)
    try {
      await api.delete(`/tickets/${ticketId}`)
      notify('Ticket deleted.')
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this ticket.'))
      setUpdating(false)
    }
  }

  if (loading) return <Loading label="Loading ticket…" />
  if (error && !ticket) return <ErrorState message={error} onRetry={retryTicket} />
  if (!ticket) return <EmptyState admin={isAdmin} />
  const id = ticket._id || ticket.id || ticketId
  const status = normalizeStatus(ticket.status)
  const title = ticket.subject || ticket.title || 'Untitled ticket'
  const requester = ticket.user?.name || ticket.name || ticket.user?.email || ticket.email

  return (
    <div className="detail-page">
      <Link to={isAdmin ? '/admin' : '/dashboard'} className="back-link"><ArrowLeft size={16} /> {isAdmin ? 'Back to overview' : 'Back to my tickets'}</Link>
      {error && <div className="inline-alert" role="alert"><CircleHelp size={18} /><span>{error}</span></div>}
      <div className="detail-heading">
        <div><span className="eyebrow">{isAdmin ? 'CUSTOMER REQUEST' : 'YOUR REQUEST'}</span><h1>{title}</h1><div className="detail-meta"><span>Ticket #{String(id).slice(-7)}</span><i /> <span>Created {formatDate(ticket.createdAt || ticket.created_at)}</span></div></div>
        <span className={`status-pill status-${status}`}>{statusLabel(ticket.status)}</span>
      </div>
      <div className="detail-grid">
        <article className="content-card detail-description">
          <div className="detail-section-title"><div className="avatar avatar-small">{(requester || 'U').slice(0, 1).toUpperCase()}</div><div><strong>{requester || 'You'}</strong><span>Submitted {formatDate(ticket.createdAt || ticket.created_at)}</span></div></div>
          <div className="description-copy">{ticket.description || 'No description was provided.'}</div>
          <div className="detail-footer"><span><span className={`priority-mark priority-${String(ticket.priority || 'normal').toLowerCase()}`}>{ticket.priority || 'Normal'} priority</span></span><span>Last updated {formatDate(ticket.updatedAt || ticket.updated_at || ticket.createdAt || ticket.created_at)}</span></div>
        </article>
        <aside className="content-card detail-sidebar">
          <span className="eyebrow">REQUEST DETAILS</span>
          <DetailItem label="Status"><span className={`status-pill status-${status}`}>{statusLabel(ticket.status)}</span></DetailItem>
          {isAdmin && <DetailItem label="Requester">{requester || 'Customer'}</DetailItem>}
          {isAdmin && <div className="field status-select-field"><label htmlFor="admin-status">Update status</label><select id="admin-status" value={status} disabled={updating} onChange={(event) => updateStatus(event.target.value)}>{(STATUS_TRANSITIONS[status] || [status]).map((nextStatus) => <option key={nextStatus} value={nextStatus}>{statusLabel(nextStatus)}</option>)}</select></div>}
          <div className="detail-actions">
            {!isAdmin && status === 'open' && <Link className="button button-outline full-width" to={`/tickets/${id}/edit`}>Edit ticket</Link>}
            {!isAdmin && status === 'open' && <button type="button" className="button button-danger-quiet full-width" onClick={deleteTicket} disabled={updating}><Trash2 size={16} /> Delete ticket</button>}
          </div>
        </aside>
      </div>
      <div className="response-note"><div className="response-note-icon"><LifeBuoy size={18} /></div><div><strong>Need to add more context?</strong><span>{isAdmin ? 'Reach out to the requester for any additional information.' : status === 'open' ? 'You can edit your ticket while it’s open.' : 'This request can no longer be edited. Contact support if you need to add context.'}</span></div>{!isAdmin && status === 'open' && <Link to={`/tickets/${id}/edit`} aria-label="Edit ticket"><ArrowRight size={17} /></Link>}</div>
    </div>
  )
}

function DetailItem({ label, children }) {
  return <div className="detail-item"><span>{label}</span><div>{children}</div></div>
}

const STATUS_TRANSITIONS = {
  open: ['open', 'in-progress', 'resolved'],
  'in-progress': ['open', 'in-progress', 'resolved'],
  resolved: ['open', 'in-progress', 'resolved'],
}

function AppRoutes() {
  const { isAdmin } = useAuth()
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={isAdmin ? <Navigate to="/admin" replace /> : <Dashboard />} />
          <Route path="/admin" element={isAdmin ? <Dashboard /> : <Navigate to="/dashboard" replace />} />
          <Route path="/tickets/new" element={isAdmin ? <Navigate to="/admin" replace /> : <TicketEditor />} />
          <Route path="/tickets/:ticketId/edit" element={isAdmin ? <Navigate to="/admin" replace /> : <TicketEditor edit />} />
          <Route path="/tickets/:ticketId" element={<TicketDetail />} />
        </Route>
      </Route>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

function HomeRedirect() {
  const { user, isAdmin } = useAuth()
  return <Navigate to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'} replace />
}

function NotFound() {
  return <div className="not-found"><span className="state-icon"><Search size={22} /></span><h1>Page not found</h1><p>We couldn’t find the page you were looking for.</p><Link className="button button-primary" to="/">Go to your workspace</Link></div>
}

export default function App() {
  return <BrowserRouter><AuthProvider><ToastProvider><AppRoutes /></ToastProvider></AuthProvider></BrowserRouter>
}

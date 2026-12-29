import { useEffect, useMemo, useState } from 'react';
import { apiRequest, clearLogin, getToken } from './lib/api';
import { formatLocalDate, toIsoWithLocalOffset } from './lib/dateTime';
import { io, Socket } from 'socket.io-client';
import { CalendarDays, LayoutDashboard, Layers3, LogOut, Plus, Search, Trash2, Clock3, ShieldCheck, X, UploadCloud, ChevronRight, Sparkles, Menu } from 'lucide-react';

type User = { id: string; username: string; role: string };
type Category = { id: string; name: string; parentId: string | null; children: Category[] };
type EventItem = { id: string; title: string; description: string; publishAt: string; createdAt: string; deletedAt: string | null; status: string; user?: { username: string }; category: { name: string }; media: { id: string; filePath: string; fileName: string }[] };

const flatten = (items: Category[], depth = 0): { id: string; label: string }[] => items.flatMap(c => [{ id: c.id, label: `${'— '.repeat(depth)}${c.name}` }, ...flatten(c.children, depth + 1)]);

export default function App() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@12345');
  const [error, setError] = useState('');
  const [page, setPage] = useState<'events' | 'categories' | 'create'>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<EventItem | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [parentId, setParentId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [publishAt, setPublishAt] = useState('');
  const [photos, setPhotos] = useState<FileList | null>(null);
  const [notice, setNotice] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const signOut = (message = '') => {
    clearLogin(); setToken(''); setUser(null); setEvents([]); setError(message); setNotice('');
  };

  useEffect(() => {
    if (!token) return;
    apiRequest<{ user: User }>('/auth/me').then(r => setUser(r.user)).catch(() => signOut('Your session has expired. Please sign in again.'));
    const socket: Socket = io({ auth: { token } });
    socket.on('session:replaced', (payload: { message: string }) => signOut(payload.message));
    socket.on('connect_error', err => { if (err.message === 'SESSION_REPLACED' || err.message === 'UNAUTHORIZED') signOut('Your session was replaced. Please sign in again.'); });
    return () => { socket.disconnect(); };
  }, [token]);

  const load = async () => {
    if (!token || !user) return;
    setLoading(true);
    try {
      const [eventResult, categoryResult] = await Promise.all([
        apiRequest<{ events: EventItem[] }>(`/admin/events?status=${filter}`),
        apiRequest<{ categories: Category[] }>('/admin/categories')
      ]);
      setEvents(eventResult.events); setCategories(categoryResult.categories);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [token, user, filter]);
  const categoryOptions = useMemo(() => flatten(categories), [categories]);
  const visibleEvents = events.filter(e => `${e.title} ${e.description} ${e.user?.username || ''}`.toLowerCase().includes(search.toLowerCase()));

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    try {
      const result = await apiRequest<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      localStorage.setItem('event_token', result.token); setToken(result.token); setUser(result.user);
    } catch (e) { setError((e as Error).message); }
  };
  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch (e) {
      console.warn('Logout request failed; clearing the local session.', e);
    }
    signOut();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    try {
      await apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify({ name: categoryName, parentId: parentId || null }) });
      setCategoryName(''); setParentId(''); setNotice('Category created successfully.'); await load();
    } catch (e) { setError((e as Error).message); }
  };
  const deleteCategory = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"?`)) return;
    try { await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' }); setNotice('Category deleted.'); await load(); }
    catch (e) { setError((e as Error).message); }
  };
  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setNotice('');
    const form = new FormData();
    form.append('title', title); form.append('description', description); form.append('categoryId', categoryId);
    // datetime-local is interpreted in the browser's timezone, then serialized with the correct UTC offset.
    form.append('publishAt', toIsoWithLocalOffset(publishAt));
    Array.from(photos || []).forEach(f => form.append('photos', f));
    try {
      await apiRequest('/events', { method: 'POST', body: form });
      setTitle(''); setDescription(''); setCategoryId(''); setPublishAt(''); setPhotos(null);
      setNotice('Event created. It will appear publicly when its scheduled time arrives.'); setPage('events'); setFilter('all'); await load();
    } catch (e) { setError((e as Error).message); }
  };
  const removeEvent = async (event: EventItem, permanent: boolean) => {
    const action = permanent ? 'permanently delete' : 'move to deleted items';
    if (!confirm(`Are you sure you want to ${action} "${event.title}"?`)) return;
    try {
      await apiRequest(`/admin/events/${event.id}${permanent ? '?permanent=true' : ''}`, { method: 'DELETE' });
      setNotice(permanent ? 'Event permanently deleted.' : 'Event moved to deleted items.'); setModal(null); await load();
    } catch (e) { setError((e as Error).message); }
  };

  if (!token || !user) return <div className="login-shell"><div className="login-art"><div className="brand"><span className="brand-mark">BS</span> BABAJI SHIVRAM</div><div className="login-copy"><span className="eyebrow">CUSTOMS · LOGISTICS · TRADE</span><h1>Moving what<br/>matters.</h1><p>One connected workspace to plan, publish and manage events across the organisation.</p><div className="login-stats"><div><b>01</b><span>Plan</span></div><div><b>02</b><span>Publish</span></div><div><b>03</b><span>Connect</span></div></div></div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-card"><CalendarDays size={20}/><div><b>What’s happening</b><small>Keep every event moving forward.</small></div><span className="live-dot"/></div></div><div className="login-panel"><form className="login-form" onSubmit={login}><div className="mobile-brand brand"><span className="brand-mark">BS</span> BABAJI SHIVRAM</div><span className="eyebrow dark">WELCOME BACK</span><h2>Sign in to your workspace</h2><p className="muted">Enter your account details to continue.</p>{error && <div className="alert">{error}</div>}<label>Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required/></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required/></label><button className="primary wide">Sign in <ChevronRight size={17}/></button><div className="demo-hint"><ShieldCheck size={16}/> Demo: admin / Admin@12345</div></form></div></div>;

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}><div className="brand side-brand"><span className="brand-mark">BS</span> BABAJI SHIVRAM</div><div className="workspace-label">WORKSPACE</div><button className={`nav-item ${page === 'events' ? 'active' : ''}`} onClick={() => {setPage('events');setSidebarOpen(false)}}><LayoutDashboard size={18}/> Events <span className="nav-count">{events.length}</span></button><button className={`nav-item ${page === 'categories' ? 'active' : ''}`} onClick={() => {setPage('categories');setSidebarOpen(false)}}><Layers3 size={18}/> Categories</button><div className="sidebar-bottom"><div className="profile"><div className="avatar">{user.username.slice(0,1).toUpperCase()}</div><div><b>{user.username}</b><small>{user.role.toLowerCase()}</small></div><span className="online"/></div><button className="nav-item logout" onClick={logout}><LogOut size={17}/> Sign out</button></div></aside>
    <main className="main"><header className="topbar"><button className="mobile-menu icon-button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20}/></button><div><span className="breadcrumb">Workspace <ChevronRight size={13}/> <b>{page === 'events' ? 'Events' : page === 'categories' ? 'Categories' : 'New event'}</b></span></div><div className="top-right"><span className="timezone"><Clock3 size={15}/>{Intl.DateTimeFormat().resolvedOptions().timeZone}</span><span className="admin-pill"><ShieldCheck size={14}/> Admin</span></div></header>
    <div className="content">
      {error && <div className="alert global-alert">{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
      {notice && <div className="success global-alert">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
      {page === 'events' && <><div className="page-heading"><div><span className="eyebrow dark">OVERVIEW</span><h1>Events</h1><p className="muted">Manage your schedule, content and publishing status.</p></div><button className="primary" onClick={() => setPage('create')}><Plus size={17}/> Create event</button></div>
        <div className="stats-grid"><div className="stat-card"><span className="stat-icon violet"><CalendarDays size={18}/></span><small>Total events</small><b>{events.length}</b><em>In this view</em></div><div className="stat-card"><span className="stat-icon green"><Sparkles size={18}/></span><small>Published</small><b>{events.filter(e => e.status === 'published').length}</b><em>Visible to everyone</em></div><div className="stat-card"><span className="stat-icon amber"><Clock3 size={18}/></span><small>Waiting</small><b>{events.filter(e => e.status === 'waiting').length}</b><em>Scheduled for later</em></div></div>
        <section className="panel"><div className="panel-toolbar"><div><h3>All events</h3><p className="muted small">Review event details and publishing status.</p></div><div className="toolbar-actions"><div className="searchbox"><Search size={16}/><input placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)}/></div><select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All events</option><option value="published">Published</option><option value="waiting">Waiting</option><option value="deleted">Deleted</option></select></div></div>
        <div className="table-wrap"><table><thead><tr><th>EVENT</th><th>CREATED BY</th><th>CATEGORY</th><th>PUBLISH TIME · LOCAL</th><th>STATUS</th><th></th></tr></thead><tbody>{visibleEvents.map(ev => <tr key={ev.id}><td><div className="event-cell"><div className="event-thumb">{ev.media[0] ? <img src={ev.media[0].filePath}/> : <CalendarDays size={19}/>}</div><div><b>{ev.title}</b><small>{ev.description}</small></div></div></td><td>{ev.user?.username || '—'}</td><td><span className="category-tag">{ev.category.name}</span></td><td><span className="date-cell">{formatLocalDate(ev.publishAt)}</span></td><td><span className={`status ${ev.status}`}>{ev.status === 'waiting' ? 'Waiting' : ev.status === 'published' ? 'Published' : 'Deleted'}</span></td><td><button className="icon-button" onClick={() => setModal(ev)} title="View details"><ChevronRight size={18}/></button></td></tr>)}{!visibleEvents.length && <tr><td colSpan={6} className="empty">{loading ? 'Loading events…' : 'No events found for this filter.'}</td></tr>}</tbody></table></div><div className="table-footer">Showing {visibleEvents.length} event{visibleEvents.length === 1 ? '' : 's'} <span>Times shown in your browser timezone</span></div></section>
      </>}
      {page === 'categories' && <><div className="page-heading"><div><span className="eyebrow dark">CONTENT STRUCTURE</span><h1>Categories</h1><p className="muted">Build a flexible hierarchy for your events.</p></div></div><div className="category-layout"><section className="panel category-panel"><h3>Category tree</h3><p className="muted small">Nested categories and subcategories.</p><div className="tree">{categories.map(c => <CategoryBranch key={c.id} item={c} onDelete={deleteCategory}/>)}</div></section><section className="panel add-category"><span className="form-icon"><Layers3 size={20}/></span><h3>Add a category</h3><p className="muted small">Choose a parent to create a subcategory.</p><form onSubmit={addCategory}><label>Category name<input value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="e.g. Workshops" minLength={2} maxLength={60} required/></label><label>Parent category <select value={parentId} onChange={e => setParentId(e.target.value)}><option value="">No parent (top level)</option>{categoryOptions.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label><button className="primary wide"><Plus size={16}/> Add category</button></form></section></div></>}
      {page === 'create' && <><div className="page-heading"><div><span className="eyebrow dark">PUBLISH SOMETHING GREAT</span><h1>Create event</h1><p className="muted">Add the details now. Your event appears publicly at its scheduled time.</p></div></div><section className="panel create-panel"><form onSubmit={createEvent} className="event-form"><div className="form-section-title"><span>01</span><div><b>Event details</b><small>Give your event a clear name and description.</small></div></div><label>Event title<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Design community meetup" minLength={3} maxLength={120} required/></label><label>Description<textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What should attendees know about this event?" minLength={10} maxLength={5000} required/></label><label>Category<select value={categoryId} onChange={e => setCategoryId(e.target.value)} required><option value="">Select a category</option>{categoryOptions.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label><div className="form-section-title"><span>02</span><div><b>Publishing schedule</b><small>Choose the date and time in your local timezone.</small></div></div><label>Publish date & time<input type="datetime-local" value={publishAt} onChange={e => setPublishAt(e.target.value)} required/><small className="field-note">Your timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}. This exact moment is stored as UTC.</small></label><div className="form-section-title"><span>03</span><div><b>Event photos</b><small>Upload up to 5 images, maximum 5 MB each.</small></div></div><label className="upload-zone"><UploadCloud size={24}/><b>Choose event photos</b><span>JPG, PNG, WEBP or GIF · up to 5 files</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={e => setPhotos(e.target.files)}/>{photos?.length ? <em>{photos.length} photo(s) selected</em> : null}</label><div className="form-actions"><button type="button" className="secondary" onClick={() => setPage('events')}>Cancel</button><button className="primary"><Plus size={16}/> Save event</button></div></form></section></>}
    </div></main>
    {modal && <div className="modal-backdrop" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow dark">EVENT DETAILS</span><h2>{modal.title}</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={19}/></button></div><p>{modal.description}</p><div className="modal-meta"><span><b>Category</b>{modal.category.name}</span><span><b>Created by</b>{modal.user?.username}</span><span><b>Publish time</b>{formatLocalDate(modal.publishAt)}</span><span><b>Status</b><span className={`status ${modal.status}`}>{modal.status}</span></span></div>{modal.media.length > 0 && <div className="media-grid">{modal.media.map(m => <img key={m.id} src={m.filePath} alt={m.fileName}/>)}</div>}<div className="modal-actions">{modal.status !== 'deleted' && <button className="secondary danger-text" onClick={() => removeEvent(modal, false)}><Trash2 size={16}/> Soft delete</button>}<button className="danger" onClick={() => removeEvent(modal, true)}><Trash2 size={16}/> Permanent delete</button></div></div></div>}
  </div>;
}

function CategoryBranch({ item, onDelete, depth = 0 }: { item: Category; onDelete: (id: string, name: string) => void; depth?: number }) {
  return <div className="tree-node"><div className="tree-row" style={{ paddingLeft: depth * 22 }}><span className="tree-dot"/><span>{item.name}</span><small>{item.children.length ? `${item.children.length} subcategories` : 'Category'}</small><button className="icon-button subtle" onClick={() => onDelete(item.id, item.name)}><Trash2 size={15}/></button></div>{item.children.map(child => <CategoryBranch key={child.id} item={child} onDelete={onDelete} depth={depth + 1}/>)}</div>;
}

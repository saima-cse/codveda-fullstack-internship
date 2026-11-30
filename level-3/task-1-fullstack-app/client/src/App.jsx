import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import Menu from './Menu';
import Landing from './Landing';
import AuthForm from './AuthForm';
import Dashboard from './Dashboard';
import Products from './Products';
import Categories from './Categories';
import LowStock from './LowStock';
import Reports from './Reports';
import Activity from './Activity';
import Users from './Users';
import Settings from './Settings';
import Chat from './Chat';
import NotificationBell from './NotificationBell';
import useRealtime from './useRealtime';
import './App.css';
import './pro.css';

const NAV = [
  { label: 'Main', items: [{ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  {
    label: 'Inventory',
    items: [
      { id: 'products', label: 'Products', icon: 'box' },
      { id: 'categories', label: 'Categories', icon: 'tag' },
      { id: 'lowstock', label: 'Low stock', icon: 'alert' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { id: 'reports', label: 'Reports', icon: 'chart' },
      { id: 'activity', label: 'Activity', icon: 'activity' },
    ],
  },
  { label: 'Team', items: [{ id: 'chat', label: 'Team chat', icon: 'chat' }] },
  { label: 'Admin', admin: true, items: [{ id: 'users', label: 'Users', icon: 'users' }] },
  { label: 'Account', items: [{ id: 'settings', label: 'Settings', icon: 'settings' }] },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [view, setView] = useState('landing'); // landing | login | signup
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Real-time: notifications, chat, presence and live data refresh
  const rt = useRealtime(user, setUser, notify);

  useEffect(() => {
    api('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setPage('dashboard');
    setView('landing');
  }

  function submitSearch(e) {
    e.preventDefault();
    setSearch(query.trim());
    setPage('products');
  }

  if (loading) return <div className="spinner" />;

  if (!user) {
    return view === 'landing' ? (
      <Landing onLogin={() => setView('login')} onSignup={() => setView('signup')} />
    ) : (
      <AuthForm
        key={view}
        initialMode={view}
        onBack={() => setView('landing')}
        onLogin={(u) => { setUser(u); setPage('dashboard'); }}
      />
    );
  }

  // If an admin removes your admin role while you are on the Users page
  const activePage = page === 'users' && user.role !== 'admin' ? 'dashboard' : page;

  return (
    <>
      <header className="topbar">
        <div className="tb-brand"><span className="tb-logo">SI</span><span className="tb-name">Smart Inventory</span></div>

        <form className="tb-search" onSubmit={submitSearch}>
          <Icon name="search" size={18} />
          <input placeholder="Search products..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>

        <div className="tb-right">
          <span className={`live ${rt.connected ? 'on' : ''}`} title="Real-time connection">
            <i /> {rt.connected ? 'Live' : 'Offline'}
          </span>
          <NotificationBell rt={rt} />
          <button className="icon-btn" title="Toggle theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <Menu
            items={[
              { label: 'Settings', icon: 'settings', onClick: () => setPage('settings') },
              { divider: true },
              { label: 'Log out', icon: 'logout', danger: true, onClick: logout },
            ]}
            trigger={(toggle) => (
              <button className="avatar-btn" onClick={toggle}>
                <span className="avatar-sm">{user.name[0].toUpperCase()}</span>
                <span className="avatar-meta"><strong>{user.name}</strong><em className={`badge ${user.role}`}>{user.role}</em></span>
                <Icon name="dots" size={16} />
              </button>
            )}
          />
        </div>
      </header>

      <div className="layout">
        <aside className="side">
          {NAV.filter((g) => !g.admin || user.role === 'admin').map((g) => (
            <div key={g.label}>
              <div className="side-label">{g.label}</div>
              {g.items.map((it) => (
                <button
                  key={it.id}
                  className={`side-item ${activePage === it.id ? 'active' : ''}`}
                  onClick={() => setPage(it.id)}
                >
                  <Icon name={it.icon} size={19} /> {it.label}
                </button>
              ))}
            </div>
          ))}
        </aside>

        <main className="main">
          {activePage === 'dashboard' && <Dashboard user={user} go={setPage} version={rt.version} />}
          {activePage === 'products' && <Products user={user} notify={notify} externalSearch={search} version={rt.version} />}
          {activePage === 'categories' && <Categories user={user} notify={notify} version={rt.version} />}
          {activePage === 'lowstock' && <LowStock user={user} notify={notify} version={rt.version} />}
          {activePage === 'reports' && <Reports notify={notify} version={rt.version} />}
          {activePage === 'activity' && <Activity notify={notify} version={rt.version} />}
          {activePage === 'chat' && <Chat me={user} rt={rt} notify={notify} />}
          {activePage === 'users' && <Users me={user} notify={notify} />}
          {activePage === 'settings' && (
            <Settings user={user} onUser={setUser} notify={notify} theme={theme} setTheme={setTheme} />
          )}
        </main>
      </div>

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </>
  );
}
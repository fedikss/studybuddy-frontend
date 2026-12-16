import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { get } from '../api.js';
import { useTheme } from '../theme.jsx';
import { Avatar, Icon, ThemeToggle, Skeleton } from './ui.jsx';

export const Logo = ({ to = '/' }) => (
  <Link to={to} viewTransition className="logo"><i><Icon name="graduation" size={18} /></i>StudyBuddy</Link>
);

/** Страницы только для вошедших пользователей. */
export function RequireAuth({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page col"><Skeleton h={40} w="30%" /><Skeleton h={160} /><Skeleton h={160} /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  if (!role && user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

const NAV = [
  { to: '/search', icon: 'search', label: 'Поиск', long: 'Поиск партнёров' },
  { to: '/meetings', icon: 'calendar', label: 'Занятия', long: 'Мои занятия' },
  { to: '/profile', icon: 'user', label: 'Профиль', long: 'Профиль' },
];

/** Пункт меню: активная «капсула» перелетает между пунктами через View Transitions. */
const NavItem = ({ to, icon, children }) => (
  <NavLink to={to} viewTransition>
    {({ isActive }) => (
      <>
        {isActive && <span className="pill" />}
        <Icon name={icon} />{children}
      </>
    )}
  </NavLink>
);

/** Меню профиля: имя, профиль, тема, выход. Закрывается кликом мимо и Esc. */
function UserMenu({ user, onLogout, profileTo = '/profile' }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('mousedown', onDown);
    addEventListener('keydown', onKey);
    return () => { removeEventListener('mousedown', onDown); removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div className="usermenu" ref={box}>
      <button type="button" className={`me-btn ${open ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Меню профиля">
        <Avatar name={user.name} size="sm" /><span className="name">{user.name.split(' ')[0]}</span><Icon name="chevD" size={15} className="chev" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head"><Avatar name={user.name} /><div className="col tight"><b>{user.name}</b>{user.email && <span className="muted small">{user.email}</span>}</div></div>
          {profileTo && <Link role="menuitem" to={profileTo} viewTransition><Icon name="user" size={17} />Мой профиль</Link>}
          <button role="menuitem" type="button" onClick={(e) => toggle(e)}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</button>
          <hr />
          <button role="menuitem" type="button" className="danger" onClick={onLogout}><Icon name="logout" size={17} />Выйти</button>
        </div>
      )}
    </div>
  );
}

/** Палитра команд: Ctrl+K / ⌘K. */
function CommandPalette({ commands, open, onClose }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const input = useRef(null);
  const list = useMemo(() => commands.filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase())), [commands, q]);
  useEffect(() => {
    if (open) {
      setQ('');
      setI(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);
  if (!open) return null;
  const run = (c) => { onClose(); c.run(); };
  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    if (e.key === 'Enter' && list[i]) run(list[i]);
  };
  return (
    <div className="overlay top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Палитра команд">
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={onKey} placeholder="Куда перейти или что сделать…" aria-label="Команда" />
        <ul>
          {list.map((c, n) => (
            <li key={c.label}><button className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={() => run(c)}><Icon name={c.icon} size={18} />{c.label}<span className="hint">{n === i ? '↵' : ''}</span></button></li>
          ))}
          {list.length === 0 && <li className="muted small" style={{ padding: 14 }}>Ничего не найдено</li>}
        </ul>
      </div>
    </div>
  );
}

function usePalette(items) {
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const commands = [
    ...items.map((n) => ({ label: n.long || n.label, icon: n.icon, run: () => navigate(n.to, { viewTransition: true }) })),
    { label: 'Сменить тему оформления', icon: 'moon', run: toggle },
    { label: 'Выйти из аккаунта', icon: 'logout', run: logout },
  ];
  return { setOpen, palette: <CommandPalette commands={commands} open={open} onClose={() => setOpen(false)} /> };
}

export function UserShell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { setOpen, palette } = usePalette(NAV);
  return (
    <>
      <div className="ambient" aria-hidden="true"><div className="grid-lines" /><i /></div>
      <header className="topbar app">
        <div className="topbar-in">
          <Logo to="/search" />
          <nav className="nav" aria-label="Основное меню">
            {NAV.map((n) => <NavItem key={n.to} to={n.to} icon={n.icon}><span className="long">{n.long}</span><span className="short">{n.label}</span></NavItem>)}
          </nav>
          <div className="userbox right">
            <button className="btn ghost sm cmdk" onClick={() => setOpen(true)} aria-label="Палитра команд"><Icon name="search" size={16} /><span className="kbd">Ctrl K</span></button>
            <ThemeToggle />
            <UserMenu user={user} onLogout={logout} />
            <button className="btn sm logout-btn" onClick={logout} title="Выйти из аккаунта"><Icon name="logout" size={15} /><span>Выйти</span></button>
          </div>
        </div>
      </header>
      <main className="page" key={pathname}><Outlet /></main>
      <nav className="bottom-nav" aria-label="Мобильное меню">
        {NAV.map((n) => <NavLink key={n.to} to={n.to} viewTransition><Icon name={n.icon} />{n.label}</NavLink>)}
      </nav>
      {palette}
    </>
  );
}

const ADMIN_NAV = [
  { to: '/admin', icon: 'dashboard', label: 'Дашборд', end: true },
  { to: '/admin/users', icon: 'users', label: 'Пользователи' },
  { to: '/admin/moderation', icon: 'flag', label: 'Модерация' },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { palette } = usePalette(ADMIN_NAV);
  const [openReports, setOpenReports] = useState(0);
  useEffect(() => {
    const load = () => get('/api/admin/stats').then((s) => setOpenReports(s.openReports)).catch(() => {});
    load();
    addEventListener('studybuddy:reports', load); // модерация сообщает, что жалоба закрыта
    return () => removeEventListener('studybuddy:reports', load);
  }, [pathname]);
  return (
    <div className="admin">
      <div className="ambient" aria-hidden="true"><div className="grid-lines" /><i /></div>
      <aside className="sidebar">
        <Logo to="/admin" />
        {ADMIN_NAV.map((n) => (
          <NavLink key={n.to} className="link" to={n.to} end={n.end} viewTransition>
            <Icon name={n.icon} size={18} />{n.label}{n.to === '/admin/moderation' && openReports > 0 && <span className="badge">{openReports}</span>}
          </NavLink>
        ))}
        <div className="col tight me">
          <div className="row"><Avatar name={user.name} size="sm" /><span className="small">{user.name}</span></div>
          <div className="row"><ThemeToggle /><button className="btn sm grow" onClick={logout}><Icon name="logout" size={15} />Выйти</button></div>
          <span className="hint">Ctrl K — быстрые команды</span>
        </div>
      </aside>
      <main className="admin-main" key={pathname}><Outlet /></main>
      {palette}
    </div>
  );
}

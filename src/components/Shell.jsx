import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { get } from '../api.js';
import { Avatar, Icon, ThemeToggle, Skeleton } from './ui.jsx';

export const Logo = ({ to = '/' }) => (
  <Link to={to} className="logo"><i><Icon name="graduation" size={19} /></i>StudyBuddy</Link>
);

/** Страницы только для вошедших пользователей. */
export function RequireAuth({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page col"><Skeleton h={32} w="30%" /><Skeleton h={160} /><Skeleton h={160} /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

const NAV = [
  { to: '/search', icon: 'search', label: 'Поиск' },
  { to: '/meetings', icon: 'calendar', label: 'Занятия' },
  { to: '/profile', icon: 'user', label: 'Профиль' },
];

export function UserShell() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Logo to="/search" />
          <nav className="nav" aria-label="Основное меню">
            {NAV.map((n) => <NavLink key={n.to} to={n.to}><Icon name={n.icon} />{n.label === 'Поиск' ? 'Поиск партнёров' : n.label === 'Занятия' ? 'Мои занятия' : n.label}</NavLink>)}
          </nav>
          <div className="userbox right">
            <ThemeToggle />
            <Link to="/profile" aria-label="Профиль"><Avatar name={user.name} size="sm" /></Link>
            <span className="name">{user.name}</span>
            <button className="btn ghost icon" onClick={logout} aria-label="Выйти" title="Выйти"><Icon name="logout" /></button>
          </div>
        </div>
      </header>
      <main className="page"><Outlet /></main>
      <nav className="bottom-nav" aria-label="Мобильное меню">
        {NAV.map((n) => <NavLink key={n.to} to={n.to}><Icon name={n.icon} />{n.label}</NavLink>)}
      </nav>
    </>
  );
}

export function AdminShell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(0);
  useEffect(() => {
    get('/api/admin/stats').then((s) => setOpen(s.openReports)).catch(() => {});
  }, []);
  return (
    <div className="admin">
      <aside className="sidebar">
        <Logo to="/admin" />
        <NavLink className="link" to="/admin" end><Icon name="dashboard" />Дашборд</NavLink>
        <NavLink className="link" to="/admin/users"><Icon name="users" />Пользователи</NavLink>
        <NavLink className="link" to="/admin/moderation"><Icon name="flag" />Модерация {open > 0 && <span className="badge">{open}</span>}</NavLink>
        <div className="col tight" style={{ marginTop: 'auto', padding: 10 }}>
          <div className="row"><Avatar name={user.name} size="sm" /><span className="small" style={{ color: '#c4c9d4' }}>{user.name}</span></div>
          <div className="row"><ThemeToggle /><button className="btn sm grow" onClick={logout}><Icon name="logout" size={16} />Выйти</button></div>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}

import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Map,
  MessageCircle,
  SearchCheck
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAppState } from '@/state/app-state';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/matching', label: 'Matching', icon: SearchCheck },
  { to: '/logistics', label: 'Logistics', icon: Map },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/whatsapp', label: 'WhatsApp', icon: MessageCircle }
];

export function AppShell() {
  const { state, logout, clearNotice } = useAppState();

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <span aria-hidden="true" className="brand-mark">
            FC
          </span>
          <div>
            <strong>FarmConnect SA</strong>
            <small>Control Tower</small>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                <Icon aria-hidden="true" size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">Limpopo → Gauteng</p>
            <h1>Tomato corridor operations</h1>
          </div>

          <div className="user-menu">
            <div>
              <strong>{state.auth.user?.name ?? 'Operator'}</strong>
              <small>{state.auth.user?.roles.join(', ')}</small>
            </div>
            <button type="button" className="button button-secondary" onClick={logout}>
              <LogOut aria-hidden="true" size={16} />
              Sign out
            </button>
          </div>
        </header>

        {state.notice ? (
          <div className={`notice notice-${state.notice.kind}`} role="status">
            <span>{state.notice.message}</span>
            <button type="button" onClick={clearNotice} aria-label="Dismiss notification">
              ×
            </button>
          </div>
        ) : null}

        <main id="main-content" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

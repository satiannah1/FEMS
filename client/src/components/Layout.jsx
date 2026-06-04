import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBadgeCounts } from '../hooks/useBadgeCounts';
import toast from 'react-hot-toast';
import ReportDownload from './ReportDownload';
import './Layout.css';

const NAV = [
  { to: '/',              label: 'Dashboard',      icon: '📊', exact: true, roles: ['admin','inspector','user'] },
  { to: '/companies',     label: 'Companies',      icon: '🏢',              roles: ['admin','inspector','user'] },
  { to: '/extinguishers', label: 'Extinguishers',  icon: '🧯',              roles: ['admin','inspector','user'] },
  { to: '/inspections',   label: 'Inspections',    icon: '🔍', badge: 'inspections', roles: ['admin','inspector','user'] },
  { to: '/maintenance',   label: 'Maintenance',    icon: '🔧',              roles: ['admin','inspector'] },
  { to: '/notifications', label: 'Notifications',  icon: '🔔', badge: 'notifications', roles: ['admin','inspector','user'] },
  { to: '/users',         label: 'User Accounts',  icon: '👥',              roles: ['admin'] },
  { to: '/profile',       label: 'My Profile',     icon: '👤',              roles: ['admin','inspector','user'] },
];

function NavBadge({ count }) {
  if (!count) return null;
  return (
    <span className="nav-badge">{count > 99 ? '99+' : count}</span>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { notifCount, inspectionCount } = useBadgeCounts(user);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getBadgeCount = (badgeKey, role) => {
    if (badgeKey === 'notifications') return notifCount;
    if (badgeKey === 'inspections' && role === 'inspector') return inspectionCount;
    return 0;
  };

  const filtered = NAV.filter((n) => n.roles.includes(user?.role));

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-icon">🔥</span>
          <div>
            <div className="brand-name">TWZ Ltd</div>
            <div className="brand-sub">Fire Safety</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {filtered.map(({ to, label, icon, exact, badge }) => {
            const count = getBadgeCount(badge, user?.role);
            return (
              <NavLink
                key={to}
                to={to}
                end={exact}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-icon">{icon}</span>
                <span className="nav-label">{label}</span>
                <NavBadge count={count} />
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/profile"
            className="user-info"
            style={{ textDecoration: 'none' }}
            onClick={() => setSidebarOpen(false)}
          >
            <div className="user-avatar">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="user-details">
              <div className="user-name">{user?.firstName} {user?.lastName}</div>
              <div className={`badge badge-${user?.role}`}>{user?.role}</div>
            </div>
          </Link>
          <button className="logout-btn" onClick={handleLogout}>
            <span>⏏</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
            ☰
          </button>
          <div className="topbar-title">TWZ Ltd — Fire Extinguisher Management</div>
          <div className="topbar-user">
            <ReportDownload />
            <Link to="/notifications" className="topbar-bell" title="Notifications">
              🔔
              {notifCount > 0 && (
                <span className="topbar-badge">{notifCount > 99 ? '99+' : notifCount}</span>
              )}
            </Link>
            <span className="topbar-name">{user?.firstName} {user?.lastName}</span>
            <div className={`badge badge-${user?.role}`}>{user?.role}</div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

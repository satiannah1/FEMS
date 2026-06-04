import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

function StatusBadge({ status }) {
  const map = { active: 'Active', expiring_soon: 'Expiring Soon', expired: 'Expired' };
  return <span className={`badge badge-${status}`}>{map[status] || status}</span>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ companies: [], extinguishers: [], inspections: [], stats: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getCompanies(),
      api.getExtinguishers('limit=100'),
      api.getInspections('limit=5&status=scheduled'),
      api.notificationStats().catch(() => ({ unseen: 0 })),
    ])
      .then(([cRes, eRes, iRes, stats]) => {
        setData({
          companies: cRes.companies ?? cRes,
          extinguishers: eRes.extinguishers ?? eRes,
          inspections: iRes.inspections ?? [],
          stats,
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const { companies, extinguishers, inspections, stats } = data;
  const expired = extinguishers.filter((x) => x.status === 'expired').length;
  const expiring = extinguishers.filter((x) => x.status === 'expiring_soon').length;
  const active = extinguishers.filter((x) => x.status === 'active').length;

  if (loading) return <div className="loading-screen">Loading dashboard…</div>;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.firstName} {user?.lastName}</strong> — here's your fire safety overview.
          </p>
        </div>
      </div>

      {/* Alert Banner */}
      {stats.unseen > 0 && (
        <div className="alert alert-warning">
          🔔 You have <strong>{stats.unseen}</strong> unread notification{stats.unseen !== 1 ? 's' : ''}.{' '}
          <Link to="/notifications" style={{ fontWeight: 600, color: 'inherit', textDecoration: 'underline' }}>
            View now →
          </Link>
        </div>
      )}
      {expired > 0 && (
        <div className="alert alert-error">
          ⚠️ <strong>{expired}</strong> extinguisher{expired !== 1 ? 's are' : ' is'} expired and require immediate attention.
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">🏢</div>
          <div>
            <div className="stat-value">{companies.length ?? companies.length}</div>
            <div className="stat-label">Companies</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">🧯</div>
          <div>
            <div className="stat-value">{extinguishers.length}</div>
            <div className="stat-label">Total Extinguishers</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div>
            <div className="stat-value">{active}</div>
            <div className="stat-label">Active</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">⏳</div>
          <div>
            <div className="stat-value">{expiring}</div>
            <div className="stat-label">Expiring Soon</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">🚨</div>
          <div>
            <div className="stat-value" style={{ color: expired > 0 ? 'var(--danger)' : 'inherit' }}>{expired}</div>
            <div className="stat-label">Expired</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">🔔</div>
          <div>
            <div className="stat-value">{stats.unseen ?? 0}</div>
            <div className="stat-label">Unread Alerts</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Recent Extinguishers */}
        <div className="card" style={{ gridColumn: expiring > 0 ? '1' : '1 / -1' }}>
          <div className="card-header">
            <span className="card-title">🧯 Recent Extinguishers</span>
            <Link to="/extinguishers" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          <div className="table-wrapper">
            {extinguishers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🧯</div>
                <h3>No extinguishers yet</h3>
                <p>Add fire extinguishers to start tracking</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Serial</th>
                    <th>Location</th>
                    <th>Expiry</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {extinguishers.slice(0, 6).map((ext) => (
                    <tr key={ext._id}>
                      <td><strong>{ext.serialNumber}</strong></td>
                      <td>{ext.location}</td>
                      <td style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                        {new Date(ext.expiryDate).toLocaleDateString()}
                      </td>
                      <td><StatusBadge status={ext.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Upcoming Inspections */}
        {inspections.length > 0 && (
          <div className="card">
            <div className="card-header">
              <span className="card-title">🔍 Upcoming Inspections</span>
              <Link to="/inspections" className="btn btn-ghost btn-sm">View all →</Link>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Extinguisher</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inspections.map((ins) => (
                    <tr key={ins._id}>
                      <td><strong>{ins.extinguisher?.serialNumber || '—'}</strong><br /><span style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>{ins.extinguisher?.location}</span></td>
                      <td style={{ fontSize: '.8rem' }}>
                        {new Date(ins.scheduledDate).toLocaleDateString()}<br />
                        <span style={{ color: 'var(--text-muted)' }}>{ins.scheduledTime}</span>
                      </td>
                      <td><span className={`badge badge-${ins.status}`}>{ins.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <span className="card-title">⚡ Quick Actions</span>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {user?.role === 'admin' && (
            <Link to="/extinguishers" className="btn btn-primary">+ Register Extinguisher</Link>
          )}
          {(user?.role === 'user' || user?.role === 'inspector') && (
            <Link to="/inspections" className="btn btn-secondary">📅 Schedule Inspection</Link>
          )}
          {user?.role === 'inspector' && (
            <Link to="/maintenance" className="btn btn-outline">🔧 Log Maintenance</Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/users" className="btn btn-outline">👥 Manage Users</Link>
          )}
          <Link to="/notifications" className="btn btn-outline">🔔 View Notifications</Link>
        </div>
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = () => {
    setLoading(true);
    const seenParam = filter === 'unread' ? 'false' : filter === 'read' ? 'true' : undefined;
    api.getNotifications(seenParam)
      .then(setNotifications)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const markSeen = async (id) => {
    try {
      await api.markSeen(id);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAllSeen = async () => {
    try {
      await api.markAllSeen();
      toast.success('All notifications marked as seen');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const runCheck = async () => {
    setRunning(true);
    try {
      await api.runExpiryCheck();
      toast.success('Expiry check completed — notifications updated');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const unseen = notifications.filter((n) => !n.seen).length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="page-subtitle">
            Expiry warnings and alerts for fire extinguishers.
            {unseen > 0 && <strong style={{ color: 'var(--danger)', marginLeft: 8 }}>{unseen} unread</strong>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {unseen > 0 && (
            <button className="btn btn-outline" onClick={markAllSeen}>✓ Mark all seen</button>
          )}
          {user?.role === 'admin' && (
            <button
              className={`btn btn-secondary ${running ? 'btn-loading' : ''}`}
              onClick={runCheck}
              disabled={running}
            >
              {running ? '' : '🔄 Run Expiry Check'}
            </button>
          )}
        </div>
      </div>

      <div className="filter-bar">
        {['all', 'unread', 'read'].map((f) => (
          <button
            key={f}
            className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'} btn-sm`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔔</div>
            <h3>No notifications</h3>
            <p>You're all caught up! Run an expiry check to scan for new alerts.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 16,
                padding: '16px 24px',
                borderBottom: '1px solid var(--border)',
                background: n.seen ? 'transparent' : 'rgba(230,57,70,.03)',
                borderLeft: n.seen ? 'none' : '3px solid var(--primary)',
              }}
            >
              <div style={{ fontSize: '1.5rem', marginTop: 2, flexShrink: 0 }}>
                {n.type === 'expired' ? '🚨' : '⚠️'}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: n.seen ? 400 : 600, marginBottom: 6, lineHeight: 1.5 }}>{n.message}</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`badge ${n.type === 'expired' ? 'badge-expired' : 'badge-expiring'}`}>
                    {n.type === 'expired' ? 'Expired' : 'Expiring Soon'}
                  </span>
                  {n.company?.name && (
                    <span style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>🏢 {n.company.name}</span>
                  )}
                  <span style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>
                    🕐 {new Date(n.createdAt).toLocaleString()}
                  </span>
                  {n.seen && n.seenAt && (
                    <span style={{ fontSize: '.75rem', color: 'var(--success)' }}>
                      ✓ Seen {new Date(n.seenAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              {!n.seen && (
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => markSeen(n._id)}
                  style={{ flexShrink: 0, marginTop: 2 }}
                >
                  Mark seen
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="alert alert-info" style={{ marginTop: 20 }}>
        <strong>Workflow:</strong> Extinguishers within 30 days of expiry trigger a warning. Once expired, an urgent alert is sent.
        Inspectors log police contact on the company page after expired alerts are marked seen.
      </div>
    </>
  );
}

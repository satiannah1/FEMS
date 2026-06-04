import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function StatusBadge({ status }) {
  const labels = { active: 'Active', expiring_soon: 'Expiring Soon', expired: 'Expired' };
  return <span className={`badge badge-${status}`}>{labels[status] || status}</span>;
}

export default function CompanyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);

  const canManageAdmin = user?.role === 'admin';
  const canNotifyPolice = user?.role === 'inspector';

  const load = () => {
    api.getCompany(id)
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const handleNotifyPolice = async () => {
    setNotifying(true);
    try {
      const res = await api.notifyPolice(id);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setNotifying(false);
    }
  };

  if (loading) return <div className="loading-screen">Loading company…</div>;
  if (!data?.company) return (
    <div>
      <Link to="/companies" className="btn btn-outline btn-sm">← Back</Link>
      <div className="alert alert-error" style={{ marginTop: 16 }}>Company not found.</div>
    </div>
  );

  const { company, extinguishers } = data;
  const expiredCount = extinguishers.filter((e) => e.status === 'expired').length;
  const expiringCount = extinguishers.filter((e) => e.status === 'expiring_soon').length;
  const activeCount = extinguishers.filter((e) => e.status === 'active').length;

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <Link to="/companies" className="btn btn-outline btn-sm">← Back to Companies</Link>
      </div>

      {/* Company Header */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--secondary)', marginBottom: 4 }}>
                🏢 {company.name}
              </h1>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 8 }}>
                <span style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>
                  <strong>Reg ID:</strong> <code style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{company.registrationId}</code>
                </span>
                <span style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>📧 {company.contactEmail}</span>
                {company.phone && <span style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>📞 {company.phone}</span>}
                {company.address && <span style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>📍 {company.address}</span>}
              </div>
            </div>
            {company.policeNotifiedAt ? (
              <div style={{ background: 'rgba(42,157,143,.1)', color: '#1a7a6e', padding: '10px 16px', borderRadius: 8, fontSize: '.85rem', fontWeight: 600 }}>
                ✅ Police notified on {new Date(company.policeNotifiedAt).toLocaleDateString()}
              </div>
            ) : expiredCount > 0 && canNotifyPolice ? (
              <button
                className={`btn btn-danger ${notifying ? 'btn-loading' : ''}`}
                onClick={handleNotifyPolice}
                disabled={notifying}
              >
                {notifying ? '' : '🚔 Log Police Contact'}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {expiredCount > 0 && (
        <div className="alert alert-error">
          🚨 <strong>{expiredCount}</strong> expired extinguisher{expiredCount !== 1 ? 's' : ''} require immediate action.
          {canNotifyPolice && !company.policeNotifiedAt && ' Ensure all notifications are marked seen, then log police contact above.'}
        </div>
      )}
      {expiringCount > 0 && (
        <div className="alert alert-warning">
          ⚠️ <strong>{expiringCount}</strong> extinguisher{expiringCount !== 1 ? 's are' : ' is'} expiring within 30 days.
        </div>
      )}

      {/* Mini Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon blue">🧯</div>
          <div><div className="stat-value">{extinguishers.length}</div><div className="stat-label">Total</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div><div className="stat-value">{activeCount}</div><div className="stat-label">Active</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">⏳</div>
          <div><div className="stat-value">{expiringCount}</div><div className="stat-label">Expiring</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">🚨</div>
          <div><div className="stat-value" style={{ color: expiredCount > 0 ? 'var(--danger)' : 'inherit' }}>{expiredCount}</div><div className="stat-label">Expired</div></div>
        </div>
      </div>

      {/* Extinguishers Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">🧯 Fire Extinguishers</span>
          {canManageAdmin && (
            <Link to="/extinguishers" className="btn btn-primary btn-sm">+ Add Extinguisher</Link>
          )}
          {user?.role === 'user' && (
            <Link to="/inspections" className="btn btn-secondary btn-sm">Schedule Inspection</Link>
          )}
        </div>
        <div className="table-wrapper">
          {extinguishers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🧯</div>
              <h3>No extinguishers registered</h3>
              <p>Add fire extinguishers for this company.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Serial No.</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Installed</th>
                  <th>Expires</th>
                  <th>Last Inspected</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {extinguishers.map((ext) => (
                  <tr key={ext._id}>
                    <td><strong>{ext.serialNumber}</strong></td>
                    <td>{ext.location}</td>
                    <td>{ext.type}</td>
                    <td>{ext.size || '—'}</td>
                    <td style={{ fontSize: '.82rem' }}>{ext.installationDate ? new Date(ext.installationDate).toLocaleDateString() : '—'}</td>
                    <td style={{ fontSize: '.82rem', color: ext.status === 'expired' ? 'var(--danger)' : 'inherit', fontWeight: ext.status === 'expired' ? 600 : 400 }}>
                      {new Date(ext.expiryDate).toLocaleDateString()}
                    </td>
                    <td style={{ fontSize: '.82rem', color: 'var(--text-muted)' }}>
                      {ext.lastInspectionDate ? new Date(ext.lastInspectionDate).toLocaleDateString() : <span style={{ color: 'var(--text-light)' }}>Never</span>}
                    </td>
                    <td><StatusBadge status={ext.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}

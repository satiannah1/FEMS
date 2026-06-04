import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { validateMaintenanceForm, today } from '../utils/validate';
import { PAGE_SIZE } from '../constants';
import toast from 'react-hot-toast';

const TYPES = ['inspection', 'repair', 'recharge', 'replacement', 'testing', 'other'];
const RESULT_STATUSES = ['passed', 'failed', 'needs_repair', 'replaced'];

const emptyForm = {
  extinguisherId: '', actionTaken: '', dateOfAction: new Date().toISOString().slice(0, 10),
  conditionsNoted: '', status: 'passed', maintenanceType: 'inspection', inspectionId: '',
};

function Pagination({ pagination, onPage }) {
  const { page, pages, total, limit } = pagination;
  if (pages <= 1) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="pagination">
      <span className="pagination-info">Showing {from}–{to} of {total}</span>
      <div className="pagination-controls">
        <button className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => {
          const p = pages <= 5 ? i + 1 : Math.max(1, page - 2) + i;
          if (p > pages) return null;
          return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onPage(p)}>{p}</button>;
        })}
        <button className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button>
      </div>
    </div>
  );
}

export default function Maintenance() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
  const [filters, setFilters] = useState({ status: '', maintenanceType: '', page: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (filters.status) p.set('status', filters.status);
    if (filters.maintenanceType) p.set('maintenanceType', filters.maintenanceType);
    p.set('page', filters.page);
    p.set('limit', PAGE_SIZE);
    return p.toString();
  }, [filters]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.getMaintenanceLogs(buildParams()),
      api.getExtinguishers('limit=200'),
      api.getInspections('status=scheduled&limit=100'),
    ])
      .then(([mRes, eRes, iRes]) => {
        setLogs(mRes.logs ?? []);
        setPagination(mRes.pagination ?? { page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
        setExtinguishers(eRes.extinguishers ?? []);
        setInspections(iRes.inspections ?? []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setShowModal(true);
  };

  const openEdit = (log) => {
    setEditing(log);
    setForm({
      extinguisherId: log.extinguisher?._id || log.extinguisher,
      actionTaken: log.actionTaken,
      dateOfAction: log.dateOfAction?.slice(0, 10) || '',
      conditionsNoted: log.conditionsNoted,
      status: log.status,
      maintenanceType: log.maintenanceType,
      inspectionId: log.inspection?._id || '',
    });
    setFormErrors({});
    setShowModal(true);
  };

  const validate = () => {
    const errs = validateMaintenanceForm(form, !!editing);
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = { ...form, inspectionId: form.inspectionId || undefined };
      if (editing) {
        await api.updateMaintenanceLog(editing._id, body);
        toast.success('Log updated');
      } else {
        await api.createMaintenanceLog(body);
        toast.success('Maintenance activity logged');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this maintenance log?')) return;
    try {
      await api.deleteMaintenanceLog(id);
      toast.success('Log deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const f = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (formErrors[field]) setFormErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const statusColor = { passed: 'badge-passed', failed: 'badge-failed', needs_repair: 'badge-needs_repair', replaced: 'badge-replaced' };
  const canLog = user?.role === 'inspector';
  const isAdmin = user?.role === 'admin';

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Maintenance Logs</h1>
          <p className="page-subtitle">
            {canLog
              ? 'Record inspection results, repairs, and maintenance activities.'
              : isAdmin
                ? 'Read-only audit view. Inspectors log all field maintenance.'
                : 'Maintenance history for your organization.'}
          </p>
        </div>
        {canLog && (
          <button className="btn btn-primary" onClick={openCreate}>+ Log Activity</button>
        )}
      </div>

      {isAdmin && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          Administrators oversee data integrity. Only <strong>inspectors</strong> create or edit maintenance logs.
        </div>
      )}

      <div className="filter-bar">
        <select className="form-control" style={{ width: 'auto' }} value={filters.maintenanceType} onChange={(e) => setFilter('maintenanceType', e.target.value)}>
          <option value="">All Types</option>
          {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
        <select className="form-control" style={{ width: 'auto' }} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All Results</option>
          {RESULT_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
          ) : logs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔧</div>
              <h3>No maintenance logs yet</h3>
              <p>Log your first maintenance activity to begin tracking records.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Extinguisher</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Action Taken</th>
                  <th>Conditions Noted</th>
                  <th>Date</th>
                  <th>Inspector</th>
                  <th>Result</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <strong>{log.extinguisher?.serialNumber || '—'}</strong>
                      <br />
                      <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{log.extinguisher?.location}</span>
                    </td>
                    <td style={{ fontSize: '.85rem' }}>{log.company?.name || '—'}</td>
                    <td>
                      <span style={{ fontSize: '.78rem', padding: '3px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)', textTransform: 'capitalize' }}>
                        {log.maintenanceType}
                      </span>
                    </td>
                    <td style={{ fontSize: '.85rem', maxWidth: 200 }}>{log.actionTaken}</td>
                    <td style={{ fontSize: '.82rem', color: 'var(--text-muted)', maxWidth: 180 }}>{log.conditionsNoted}</td>
                    <td style={{ fontSize: '.82rem' }}>{new Date(log.dateOfAction).toLocaleDateString()}</td>
                    <td style={{ fontSize: '.82rem' }}>
                      {log.inspector ? `${log.inspector.firstName} ${log.inspector.lastName}` : '—'}
                    </td>
                    <td><span className={`badge ${statusColor[log.status] || ''}`}>{log.status.replace('_', ' ')}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {canLog && String(log.inspector?._id) === String(user?._id) && (
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(log)}>✏️</button>
                        )}
                        {isAdmin && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(log._id)} title="Remove invalid record (data integrity)">🗑️</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination pagination={pagination} onPage={(p) => setFilters((f) => ({ ...f, page: p }))} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? '✏️ Edit Log' : '🔧 Log Maintenance Activity'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Extinguisher *</label>
                  <select
                    className={`form-control ${formErrors.extinguisherId ? 'is-invalid' : ''}`}
                    value={form.extinguisherId}
                    onChange={f('extinguisherId')}
                    disabled={!!editing}
                  >
                    <option value="">Select extinguisher…</option>
                    {extinguishers.map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.serialNumber} — {e.location} ({e.company?.name})
                      </option>
                    ))}
                  </select>
                  {formErrors.extinguisherId && <span className="form-error">⚠ {formErrors.extinguisherId}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Maintenance Type</label>
                    <select className="form-control" value={form.maintenanceType} onChange={f('maintenanceType')}>
                      {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Action *</label>
                    <input
                      className={`form-control ${formErrors.dateOfAction ? 'is-invalid' : ''}`}
                      type="date"
                      value={form.dateOfAction}
                      max={today()}
                      onChange={f('dateOfAction')}
                    />
                    {formErrors.dateOfAction && <span className="form-error">⚠ {formErrors.dateOfAction}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Action Taken * <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '.75rem' }}>(min 10 chars)</span></label>
                  <textarea
                    className={`form-control ${formErrors.actionTaken ? 'is-invalid' : ''}`}
                    placeholder="Describe what was done in detail…"
                    value={form.actionTaken}
                    onChange={f('actionTaken')}
                    rows={3}
                    maxLength={1000}
                    style={{ resize: 'vertical' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                    {formErrors.actionTaken
                      ? <span className="form-error">⚠ {formErrors.actionTaken}</span>
                      : <span />}
                    <span style={{ fontSize: '.72rem', color: 'var(--text-muted)' }}>{form.actionTaken.length}/1000</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Conditions Noted * <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '.75rem' }}>(min 10 chars)</span></label>
                  <textarea
                    className={`form-control ${formErrors.conditionsNoted ? 'is-invalid' : ''}`}
                    placeholder="Describe the condition of the unit in detail…"
                    value={form.conditionsNoted}
                    onChange={f('conditionsNoted')}
                    rows={3}
                    maxLength={1000}
                    style={{ resize: 'vertical' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                    {formErrors.conditionsNoted
                      ? <span className="form-error">⚠ {formErrors.conditionsNoted}</span>
                      : <span />}
                    <span style={{ fontSize: '.72rem', color: 'var(--text-muted)' }}>{form.conditionsNoted.length}/1000</span>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Result / Status *</label>
                    <select className={`form-control ${formErrors.status ? 'is-invalid' : ''}`} value={form.status} onChange={f('status')}>
                      {RESULT_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                    {formErrors.status && <span className="form-error">⚠ {formErrors.status}</span>}
                  </div>
                  {!editing && (
                    <div className="form-group">
                      <label className="form-label">Linked Inspection (optional)</label>
                      <select className="form-control" value={form.inspectionId} onChange={f('inspectionId')}>
                        <option value="">None</option>
                        {inspections.map((ins) => (
                          <option key={ins._id} value={ins._id}>
                            {ins.extinguisher?.serialNumber} — {new Date(ins.scheduledDate).toLocaleDateString()} {ins.scheduledTime}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className={`btn btn-primary ${saving ? 'btn-loading' : ''}`} disabled={saving}>
                  {saving ? '' : editing ? 'Update' : 'Save Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

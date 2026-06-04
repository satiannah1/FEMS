import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { validateInspectionForm, today } from '../utils/validate';
import { PAGE_SIZE } from '../constants';
import toast from 'react-hot-toast';

const STATUSES = ['scheduled', 'completed', 'cancelled', 'missed'];

const emptyForm = {
  extinguisherId: '', scheduledDate: '', scheduledTime: '09:00',
  assignedInspectorId: '', notes: '',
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

export default function Inspections() {
  const { user } = useAuth();
  const [inspections, setInspections] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [inspectors, setInspectors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
  const [filters, setFilters] = useState({ status: '', page: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (filters.status) p.set('status', filters.status);
    p.set('page', filters.page);
    p.set('limit', PAGE_SIZE);
    return p.toString();
  }, [filters]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.getInspections(buildParams()),
      api.getExtinguishers('limit=200'),
      user?.role === 'user' || user?.role === 'inspector'
        ? api.getInspectors()
        : Promise.resolve({ inspectors: [] }),
    ])
      .then(([iRes, eRes, inspRes]) => {
        setInspections(iRes.inspections ?? []);
        setPagination(iRes.pagination ?? { page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
        setExtinguishers(eRes.extinguishers ?? []);
        setInspectors(inspRes.inspectors ?? []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [buildParams, user?.role]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setShowModal(true);
  };

  const openEdit = (ins) => {
    setEditing(ins);
    setForm({
      extinguisherId: ins.extinguisher?._id || ins.extinguisher,
      scheduledDate: ins.scheduledDate?.slice(0, 10) || '',
      scheduledTime: ins.scheduledTime || '09:00',
      assignedInspectorId: ins.assignedInspector?._id || '',
      notes: ins.notes || '',
    });
    setFormErrors({});
    setShowModal(true);
  };

  const validate = () => {
    const errs = validateInspectionForm(form, !!editing);
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = {
        extinguisherId: form.extinguisherId,
        scheduledDate: form.scheduledDate,
        scheduledTime: form.scheduledTime,
        assignedInspectorId: form.assignedInspectorId || undefined,
        notes: form.notes,
      };
      if (editing) {
        await api.updateInspection(editing._id, body);
        toast.success('Inspection updated');
      } else {
        await api.createInspection(body);
        toast.success('Inspection scheduled successfully');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.updateInspection(id, { status });
      toast.success(`Inspection marked as ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Cancel and delete this inspection?')) return;
    try {
      await api.deleteInspection(id);
      toast.success('Inspection deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const f = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (formErrors[field]) setFormErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const canSchedule = user?.role === 'user' || user?.role === 'inspector';
  const canConduct = user?.role === 'inspector';
  const isAdmin = user?.role === 'admin';

  const subtitles = {
    admin: 'System overview of all scheduled inspections (read-only).',
    inspector: 'Conduct inspections, log results, and manage your assigned schedule.',
    user: 'View extinguisher inspections and request new inspection appointments.',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Inspections</h1>
          <p className="page-subtitle">{subtitles[user?.role] || subtitles.user}</p>
        </div>
        {canSchedule && (
          <button className="btn btn-primary" onClick={openCreate}>+ Schedule Inspection</button>
        )}
      </div>

      {isAdmin && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          Admin accounts manage users and data integrity. Field inspections are performed by <strong>inspectors</strong>.
        </div>
      )}

      <div className="filter-bar">
        <select className="form-control" style={{ width: 'auto' }} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
          ) : inspections.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔍</div>
              <h3>No inspections found</h3>
              <p>Schedule your first inspection to get started.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Extinguisher</th>
                  <th>Company</th>
                  <th>Scheduled Date</th>
                  <th>Time</th>
                  <th>Assigned Inspector</th>
                  <th>Scheduled By</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inspections.map((ins) => (
                  <tr key={ins._id}>
                    <td>
                      <strong>{ins.extinguisher?.serialNumber || '—'}</strong>
                      <br />
                      <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{ins.extinguisher?.location}</span>
                    </td>
                    <td style={{ fontSize: '.85rem' }}>{ins.company?.name || '—'}</td>
                    <td style={{ fontSize: '.85rem' }}>{new Date(ins.scheduledDate).toLocaleDateString()}</td>
                    <td style={{ fontSize: '.85rem' }}>{ins.scheduledTime}</td>
                    <td style={{ fontSize: '.85rem' }}>
                      {ins.assignedInspector
                        ? `${ins.assignedInspector.firstName} ${ins.assignedInspector.lastName}`
                        : <span style={{ color: 'var(--text-light)' }}>Unassigned</span>}
                    </td>
                    <td style={{ fontSize: '.82rem', color: 'var(--text-muted)' }}>
                      {ins.scheduledBy ? `${ins.scheduledBy.firstName} ${ins.scheduledBy.lastName}` : '—'}
                    </td>
                    <td><span className={`badge badge-${ins.status}`}>{ins.status}</span></td>
                    <td style={{ fontSize: '.8rem', color: 'var(--text-muted)', maxWidth: 160 }}>
                      {ins.notes || <span style={{ color: 'var(--text-light)' }}>—</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {canConduct && ins.status === 'scheduled' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => updateStatus(ins._id, 'completed')}>✔ Complete</button>
                            <button className="btn btn-warning btn-sm" onClick={() => updateStatus(ins._id, 'missed')}>⚠ Missed</button>
                            <button className="btn btn-outline btn-sm" onClick={() => openEdit(ins)}>✏️</button>
                          </>
                        )}
                        {user?.role === 'user' &&
                          ins.status === 'scheduled' &&
                          String(ins.scheduledBy?._id || ins.scheduledBy) === String(user?._id) && (
                          <button className="btn btn-outline btn-sm" onClick={() => updateStatus(ins._id, 'cancelled')}>
                            Cancel
                          </button>
                        )}
                        {(isAdmin || canConduct) && ins.status !== 'completed' && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(ins._id)}>🗑️</button>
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
              <h3 className="modal-title">{editing ? '✏️ Edit Inspection' : '📅 Schedule Inspection'}</h3>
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
                    required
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
                    <label className="form-label">Scheduled Date *</label>
                    <input
                      className={`form-control ${formErrors.scheduledDate ? 'is-invalid' : ''}`}
                      type="date"
                      value={form.scheduledDate}
                      onChange={f('scheduledDate')}
                      min={today()}
                    />
                    {formErrors.scheduledDate && <span className="form-error">⚠ {formErrors.scheduledDate}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Time *</label>
                    <input
                      className={`form-control ${formErrors.scheduledTime ? 'is-invalid' : ''}`}
                      type="time"
                      value={form.scheduledTime}
                      onChange={f('scheduledTime')}
                    />
                    {formErrors.scheduledTime && <span className="form-error">⚠ {formErrors.scheduledTime}</span>}
                  </div>
                </div>

                {canSchedule && !editing && (
                  <div className="form-group">
                    <label className="form-label">Assign Inspector (optional)</label>
                    <select className="form-control" value={form.assignedInspectorId} onChange={f('assignedInspectorId')}>
                      <option value="">Unassigned — any inspector may accept</option>
                      {inspectors.map((ins) => (
                        <option key={ins._id} value={ins._id}>
                          {ins.firstName} {ins.lastName} ({ins.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <textarea
                    className={`form-control ${formErrors.notes ? 'is-invalid' : ''}`}
                    placeholder="Any special instructions…"
                    value={form.notes}
                    onChange={f('notes')}
                    rows={3}
                    maxLength={500}
                    style={{ resize: 'vertical' }}
                  />
                  {formErrors.notes && <span className="form-error">⚠ {formErrors.notes}</span>}
                  <span style={{ fontSize: '.72rem', color: 'var(--text-muted)', float: 'right' }}>
                    {form.notes.length}/500
                  </span>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className={`btn btn-primary ${saving ? 'btn-loading' : ''}`} disabled={saving}>
                  {saving ? '' : editing ? 'Update' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

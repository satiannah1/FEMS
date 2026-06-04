import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { validateExtinguisherForm, today } from '../utils/validate';
import { PAGE_SIZE } from '../constants';
import toast from 'react-hot-toast';

const TYPES = ['Water', 'CO2', 'Foam', 'Dry Chemical'];
const SIZES = ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'];
const STATUSES = ['active', 'expiring_soon', 'expired'];

const emptyForm = {
  serialNumber: '', location: '', type: 'Dry Chemical', size: '5 lbs',
  installationDate: '', expiryDate: '', companyId: '', lastInspectionDate: '',
};

function StatusBadge({ status }) {
  const labels = { active: 'Active', expiring_soon: 'Expiring Soon', expired: 'Expired' };
  return <span className={`badge badge-${status}`}>{labels[status] || status}</span>;
}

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
          return (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onPage(p)}>{p}</button>
          );
        })}
        <button className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button>
      </div>
    </div>
  );
}

export default function Extinguishers() {
  const { user } = useAuth();
  const [extinguishers, setExtinguishers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
  const [filters, setFilters] = useState({ status: '', search: '', page: 1 });
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  const canManage = user?.role === 'admin';
  const isUser = user?.role === 'user';

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (filters.status) p.set('status', filters.status);
    if (filters.search) p.set('search', filters.search);
    p.set('page', filters.page);
    p.set('limit', PAGE_SIZE);
    return p.toString();
  }, [filters]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.getExtinguishers(buildParams()), api.getCompanies()])
      .then(([eRes, cRes]) => {
        setExtinguishers(eRes.extinguishers ?? eRes);
        setPagination(eRes.pagination ?? { page: 1, pages: 1, total: (eRes.extinguishers ?? eRes).length, limit: PAGE_SIZE });
        const cos = cRes.companies ?? cRes;
        setCompanies(cos);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, companyId: companies[0]?._id || '' });
    setFormErrors({});
    setShowModal(true);
  };

  const openEdit = (ext) => {
    setEditing(ext);
    setForm({
      serialNumber: ext.serialNumber,
      location: ext.location,
      type: ext.type,
      size: ext.size,
      installationDate: ext.installationDate?.slice(0, 10) || '',
      expiryDate: ext.expiryDate?.slice(0, 10) || '',
      companyId: ext.company?._id || ext.company,
      lastInspectionDate: ext.lastInspectionDate?.slice(0, 10) || '',
    });
    setFormErrors({});
    setShowModal(true);
  };

  const validate = () => {
    const errs = validateExtinguisherForm(form, !!editing);
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const body = { ...form, lastInspectionDate: form.lastInspectionDate || undefined };
      if (editing) {
        await api.updateExtinguisher(editing._id, body);
        toast.success('Extinguisher updated');
      } else {
        await api.createExtinguisher(body);
        toast.success('Extinguisher registered');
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
    if (!window.confirm('Permanently delete this extinguisher and all related records?')) return;
    setDeleting(id);
    try {
      await api.deleteExtinguisher(id);
      toast.success('Extinguisher deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const f = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (formErrors[field]) setFormErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Fire Extinguishers</h1>
          <p className="page-subtitle">
            {canManage
              ? 'Register and maintain extinguisher records (admin data integrity).'
              : isUser
                ? 'View extinguisher status, expiry dates, and schedule inspections when needed.'
                : 'View extinguisher inventory and status across facilities.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canManage && (
            <button className="btn btn-primary" onClick={openCreate}>+ Register Extinguisher</button>
          )}
          {isUser && (
            <Link to="/inspections" className="btn btn-secondary">📅 Schedule Inspection</Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔎</span>
          <input
            className="form-control search-input"
            placeholder="Search serial or location…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        <select className="form-control" style={{ width: 'auto' }} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
          ) : extinguishers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🧯</div>
              <h3>No extinguishers found</h3>
              <p>{canManage ? 'Register your first extinguisher to get started.' : 'No records match your search.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Serial No.</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Company</th>
                  <th>Install Date</th>
                  <th>Expiry Date</th>
                  <th>Last Inspection</th>
                  <th>Status</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {extinguishers.map((ext) => (
                  <tr key={ext._id}>
                    <td><strong>{ext.serialNumber}</strong></td>
                    <td>{ext.location}</td>
                    <td>{ext.type}</td>
                    <td>{ext.size}</td>
                    <td>{ext.company?.name || '—'}</td>
                    <td style={{ fontSize: '.8rem' }}>{ext.installationDate ? new Date(ext.installationDate).toLocaleDateString() : '—'}</td>
                    <td style={{ fontSize: '.8rem', color: ext.status === 'expired' ? 'var(--danger)' : 'inherit' }}>
                      {new Date(ext.expiryDate).toLocaleDateString()}
                    </td>
                    <td style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                      {ext.lastInspectionDate ? new Date(ext.lastInspectionDate).toLocaleDateString() : <span style={{ color: 'var(--text-light)' }}>Never</span>}
                    </td>
                    <td><StatusBadge status={ext.status} /></td>
                    {canManage && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(ext)}>✏️ Edit</button>
                          {user?.role === 'admin' && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(ext._id)}
                              disabled={deleting === ext._id}
                            >
                              {deleting === ext._id ? '…' : '🗑️'}
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination pagination={pagination} onPage={(p) => setFilters((f) => ({ ...f, page: p }))} />
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? '✏️ Edit Extinguisher' : '🧯 Register Extinguisher'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Company *</label>
                  <select
                    className={`form-control ${formErrors.companyId ? 'is-invalid' : ''}`}
                    value={form.companyId}
                    onChange={f('companyId')}
                    disabled={!!editing}
                    required
                  >
                    <option value="">Select company…</option>
                    {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                  {formErrors.companyId && <span className="form-error">⚠ {formErrors.companyId}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Serial Number *</label>
                    <input
                      className={`form-control ${formErrors.serialNumber ? 'is-invalid' : ''}`}
                      placeholder="e.g. FE-2024-001"
                      value={form.serialNumber}
                      onChange={f('serialNumber')}
                    />
                    {formErrors.serialNumber && <span className="form-error">{formErrors.serialNumber}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location *</label>
                    <input
                      className={`form-control ${formErrors.location ? 'is-invalid' : ''}`}
                      placeholder="e.g. Floor 2 - Stairwell"
                      value={form.location}
                      onChange={f('location')}
                    />
                    {formErrors.location && <span className="form-error">{formErrors.location}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-control" value={form.type} onChange={f('type')}>
                      {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Size *</label>
                    <select className={`form-control ${formErrors.size ? 'is-invalid' : ''}`} value={form.size} onChange={f('size')}>
                      <option value="">Select size…</option>
                      {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {formErrors.size && <span className="form-error">{formErrors.size}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Installation Date *</label>
                    <input
                      className={`form-control ${formErrors.installationDate ? 'is-invalid' : ''}`}
                      type="date"
                      value={form.installationDate}
                      max={today()}
                      onChange={f('installationDate')}
                    />
                    {formErrors.installationDate && <span className="form-error">⚠ {formErrors.installationDate}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date *</label>
                    <input
                      className={`form-control ${formErrors.expiryDate ? 'is-invalid' : ''}`}
                      type="date"
                      value={form.expiryDate}
                      min={today()}
                      onChange={f('expiryDate')}
                    />
                    {formErrors.expiryDate && <span className="form-error">⚠ {formErrors.expiryDate}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Last Inspection Date (optional)</label>
                  <input
                    className={`form-control ${formErrors.lastInspectionDate ? 'is-invalid' : ''}`}
                    type="date"
                    value={form.lastInspectionDate}
                    max={today()}
                    onChange={f('lastInspectionDate')}
                  />
                  {formErrors.lastInspectionDate && <span className="form-error">⚠ {formErrors.lastInspectionDate}</span>}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className={`btn btn-primary ${saving ? 'btn-loading' : ''}`} disabled={saving}>
                  {saving ? '' : editing ? 'Update' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

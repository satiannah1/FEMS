import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { validateCompanyForm } from '../utils/validate';
import toast from 'react-hot-toast';

const emptyForm = { name: '', registrationId: '', address: '', contactEmail: '', phone: '' };

export default function Companies() {
  const { user } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const canManage = user?.role === 'admin';

  const load = () => {
    api.getCompanies()
      .then((res) => setCompanies(res.companies ?? res))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, registrationId: c.registrationId, address: c.address || '', contactEmail: c.contactEmail, phone: c.phone || '' });
    setFormErrors({});
    setShowModal(true);
  };

  const validate = () => {
    const errs = validateCompanyForm(form, !!editing);
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        await api.updateCompany(editing._id, form);
        toast.success('Company updated');
      } else {
        await api.createCompany(form);
        toast.success('Company created');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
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
          <h1>Companies</h1>
          <p className="page-subtitle">Manage facilities and track extinguisher compliance per company.</p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={openCreate}>+ Add Company</button>
        )}
      </div>

      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
          ) : companies.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🏢</div>
              <h3>No companies yet</h3>
              <p>{canManage ? 'Register your first company to start tracking.' : 'No companies assigned to you.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Registration ID</th>
                  <th>Contact Email</th>
                  <th>Phone</th>
                  <th>Extinguishers</th>
                  <th>Police Notified</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c._id}>
                    <td><strong>{c.name}</strong></td>
                    <td><code style={{ fontSize: '.8rem', background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{c.registrationId}</code></td>
                    <td style={{ fontSize: '.85rem' }}>{c.contactEmail}</td>
                    <td style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>{c.phone || '—'}</td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{c.extinguisherCount ?? 0}</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '.8rem', marginLeft: 4 }}>units</span>
                    </td>
                    <td>
                      {c.policeNotifiedAt ? (
                        <span style={{ color: 'var(--success)', fontSize: '.82rem' }}>
                          ✓ {new Date(c.policeNotifiedAt).toLocaleDateString()}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-light)', fontSize: '.82rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/companies/${c._id}`} className="btn btn-secondary btn-sm">View</Link>
                        {canManage && (
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(c)}>✏️</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? '✏️ Edit Company' : '🏢 Add Company'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Company Name *</label>
                    <input
                      className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
                      placeholder="e.g. Acme Industries"
                      value={form.name}
                      onChange={f('name')}
                      maxLength={100}
                    />
                    {formErrors.name && <span className="form-error">⚠ {formErrors.name}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Registration ID *</label>
                    <input
                      className={`form-control ${formErrors.registrationId ? 'is-invalid' : ''}`}
                      placeholder="e.g. REG-2024-001"
                      value={form.registrationId}
                      onChange={f('registrationId')}
                      disabled={!!editing}
                      maxLength={30}
                    />
                    {formErrors.registrationId && <span className="form-error">⚠ {formErrors.registrationId}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Email *</label>
                  <input
                    className={`form-control ${formErrors.contactEmail ? 'is-invalid' : ''}`}
                    type="email"
                    placeholder="contact@company.com"
                    value={form.contactEmail}
                    onChange={f('contactEmail')}
                    maxLength={254}
                  />
                  {formErrors.contactEmail && <span className="form-error">⚠ {formErrors.contactEmail}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone (optional)</label>
                    <input
                      className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                      placeholder="+1 234 567 8900"
                      value={form.phone}
                      onChange={f('phone')}
                      maxLength={20}
                    />
                    {formErrors.phone && <span className="form-error">⚠ {formErrors.phone}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address (optional)</label>
                    <input
                      className={`form-control ${formErrors.address ? 'is-invalid' : ''}`}
                      placeholder="123 Main St, City"
                      value={form.address}
                      onChange={f('address')}
                      maxLength={200}
                    />
                    {formErrors.address && <span className="form-error">⚠ {formErrors.address}</span>}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className={`btn btn-primary ${saving ? 'btn-loading' : ''}`} disabled={saving}>
                  {saving ? '' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

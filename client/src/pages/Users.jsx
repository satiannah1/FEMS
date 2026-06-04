import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { validateAdminCreateUserForm } from '../utils/validate';
import { PAGE_SIZE } from '../constants';
import toast from 'react-hot-toast';

const emptyCreateForm = {
  firstName: '', lastName: '', email: '', password: '', confirmPassword: '',
  role: 'inspector', companyId: '',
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
          return (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onPage(p)}>
              {p}
            </button>
          );
        })}
        <button className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button>
      </div>
    </div>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
  const [filters, setFilters] = useState({ role: '', search: '', page: 1 });

  // Edit existing user modal
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ role: '', isActive: true, companyId: '' });
  const [saving, setSaving] = useState(false);

  // Create admin/inspector modal
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const [loading, setLoading] = useState(true);

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (filters.role) p.set('role', filters.role);
    if (filters.search) p.set('search', filters.search);
    p.set('page', filters.page);
    p.set('limit', PAGE_SIZE);
    return p.toString();
  }, [filters]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.getUsers(buildParams()), api.getCompanies()])
      .then(([uRes, cRes]) => {
        setUsers(uRes.users ?? []);
        setPagination(uRes.pagination ?? { page: 1, pages: 1, total: 0, limit: PAGE_SIZE });
        setCompanies(cRes.companies ?? cRes);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [buildParams]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  /* ── Edit user ── */
  const openEdit = (u) => {
    setEditUser(u);
    setEditForm({
      role: u.role,
      isActive: u.isActive !== false,
      companyId: u.company?._id || u.company || '',
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateUser(editUser._id, editForm);
      toast.success('User updated successfully');
      setEditUser(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u) => {
    try {
      await api.updateUser(u._id, { isActive: !u.isActive });
      toast.success(u.isActive ? 'User deactivated' : 'User activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  /* ── Create admin / inspector ── */
  const openCreate = () => {
    setCreateForm(emptyCreateForm);
    setCreateErrors({});
    setShowPw(false);
    setShowCreate(true);
  };

  const cf = (field) => (e) => setCreateForm({ ...createForm, [field]: e.target.value });

  const validateCreate = () => {
    const errors = validateAdminCreateUserForm(createForm);
    setCreateErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validateCreate()) return;
    setCreating(true);
    try {
      const { message } = await api.adminCreateUser({
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
        companyId: createForm.companyId || undefined,
      });
      toast.success(message);
      setShowCreate(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const roleColors = { admin: '#c1121f', inspector: '#2563eb', user: '#475569' };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>User Management</h1>
          <p className="page-subtitle">
            Manage user accounts, roles, and access. Admin &amp; Inspector accounts must be created here.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + Register Admin / Inspector
        </button>
      </div>

      {/* Stats row */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 20 }}>
        {['admin','inspector','user'].map((r) => {
          const cnt = users.filter((u) => u.role === r).length;
          const icons = { admin: '🛡️', inspector: '🔍', user: '👤' };
          const colors = { admin: 'red', inspector: 'blue', user: 'purple' };
          return (
            <div className="stat-card" key={r} style={{ cursor: 'pointer' }} onClick={() => setFilter('role', filters.role === r ? '' : r)}>
              <div className={`stat-icon ${colors[r]}`}>{icons[r]}</div>
              <div>
                <div className="stat-value">{cnt}</div>
                <div className="stat-label" style={{ textTransform: 'capitalize' }}>{r}s</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔎</span>
          <input
            className="form-control search-input"
            placeholder="Search by name or email…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        <select
          className="form-control"
          style={{ width: 'auto' }}
          value={filters.role}
          onChange={(e) => setFilter('role', e.target.value)}
        >
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="inspector">Inspector</option>
          <option value="user">User</option>
        </select>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrapper">
          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading…</h3></div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <h3>No users found</h3>
              <p>Try adjusting your search or register a new account.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%',
                          background: roleColors[u.role] || 'var(--primary)',
                          color: '#fff', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', fontSize: '.72rem', fontWeight: 700,
                          flexShrink: 0, textTransform: 'uppercase',
                        }}>
                          {u.firstName?.[0]}{u.lastName?.[0]}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{u.firstName} {u.lastName}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>{u.email}</td>
                    <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                    <td style={{ fontSize: '.85rem' }}>
                      {u.company?.name || <span style={{ color: 'var(--text-light)' }}>—</span>}
                    </td>
                    <td>
                      <span style={{
                        fontSize: '.75rem', padding: '3px 10px', borderRadius: 999, fontWeight: 600,
                        background: u.isActive !== false ? 'rgba(42,157,143,.12)' : 'rgba(148,163,184,.15)',
                        color: u.isActive !== false ? '#1a7a6e' : '#64748b',
                      }}>
                        {u.isActive !== false ? '● Active' : '○ Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(u)}>✏️ Edit</button>
                        <button
                          className={`btn btn-sm ${u.isActive !== false ? 'btn-warning' : 'btn-success'}`}
                          onClick={() => toggleActive(u)}
                        >
                          {u.isActive !== false ? 'Deactivate' : 'Activate'}
                        </button>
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

      {/* ── Create Admin / Inspector Modal ── */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">🛡️ Register Admin / Inspector</h3>
                <p style={{ fontSize: '.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Create a privileged account. Credentials will be shared with the new user.
                </p>
              </div>
              <button className="modal-close" onClick={() => setShowCreate(false)}>×</button>
            </div>
            <form onSubmit={handleCreate} noValidate>
              <div className="modal-body">

                {/* Role selector — prominent */}
                <div className="form-group">
                  <label className="form-label">Account Role *</label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {['inspector', 'admin', 'user'].map((r) => {
                      const icons = { admin: '🛡️', inspector: '🔍', user: '👤' };
                      const descs = {
                        admin: 'Full system access — manage everything',
                        inspector: 'Conduct inspections, log maintenance',
                        user: 'View statuses & receive notifications',
                      };
                      const selected = createForm.role === r;
                      return (
                        <div
                          key={r}
                          onClick={() => setCreateForm({ ...createForm, role: r })}
                          style={{
                            flex: 1, padding: '12px', borderRadius: 10, cursor: 'pointer',
                            border: `2px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                            background: selected ? 'rgba(230,57,70,.05)' : 'var(--bg)',
                            transition: 'all .15s',
                          }}
                        >
                          <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{icons[r]}</div>
                          <div style={{ fontWeight: 600, fontSize: '.85rem', textTransform: 'capitalize', color: selected ? 'var(--primary)' : 'var(--text)' }}>
                            {r}
                          </div>
                          <div style={{ fontSize: '.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {descs[r]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {createErrors.role && <span className="form-error">{createErrors.role}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      className={`form-control ${createErrors.firstName ? 'is-invalid' : ''}`}
                      placeholder="Jane"
                      value={createForm.firstName}
                      onChange={cf('firstName')}
                      autoFocus
                    />
                    {createErrors.firstName && <span className="form-error">{createErrors.firstName}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      className={`form-control ${createErrors.lastName ? 'is-invalid' : ''}`}
                      placeholder="Smith"
                      value={createForm.lastName}
                      onChange={cf('lastName')}
                    />
                    {createErrors.lastName && <span className="form-error">{createErrors.lastName}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input
                    className={`form-control ${createErrors.email ? 'is-invalid' : ''}`}
                    type="email"
                    placeholder="jane.smith@twzltd.com"
                    value={createForm.email}
                    onChange={cf('email')}
                  />
                  {createErrors.email && <span className="form-error">{createErrors.email}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <div className="input-password">
                      <input
                        className={`form-control ${createErrors.password ? 'is-invalid' : ''}`}
                        type={showPw ? 'text' : 'password'}
                        placeholder="Min. 6 characters"
                        value={createForm.password}
                        onChange={cf('password')}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="pw-toggle"
                        onClick={() => setShowPw(!showPw)}
                        tabIndex={-1}
                      >
                        {showPw ? '🙈' : '👁️'}
                      </button>
                    </div>
                    {createErrors.password && <span className="form-error">{createErrors.password}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm Password *</label>
                    <input
                      className={`form-control ${createErrors.confirmPassword ? 'is-invalid' : ''}`}
                      type={showPw ? 'text' : 'password'}
                      placeholder="Repeat password"
                      value={createForm.confirmPassword}
                      onChange={cf('confirmPassword')}
                      autoComplete="new-password"
                    />
                    {createErrors.confirmPassword && <span className="form-error">{createErrors.confirmPassword}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Assign to Company (optional)</label>
                  <select
                    className="form-control"
                    value={createForm.companyId}
                    onChange={cf('companyId')}
                  >
                    <option value="">No company assignment</option>
                    {companies.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="alert alert-warning" style={{ marginTop: 4 }}>
                  <strong>Note:</strong> Share the email and password with the new user securely — they can change their password after first login via <em>My Profile</em>.
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button
                  type="submit"
                  className={`btn btn-primary ${creating ? 'btn-loading' : ''}`}
                  disabled={creating}
                >
                  {creating ? '' : `Create ${createForm.role.charAt(0).toUpperCase() + createForm.role.slice(1)} Account`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit User Modal ── */}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">✏️ Edit — {editUser.firstName} {editUser.lastName}</h3>
              <button className="modal-close" onClick={() => setEditUser(null)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="alert alert-info" style={{ marginBottom: 16 }}>
                  📧 {editUser.email}
                </div>

                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-control"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  >
                    <option value="admin">Admin</option>
                    <option value="inspector">Inspector</option>
                    <option value="user">User</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assigned Company</label>
                  <select
                    className="form-control"
                    value={editForm.companyId}
                    onChange={(e) => setEditForm({ ...editForm, companyId: e.target.value })}
                  >
                    <option value="">No company</option>
                    {companies.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={editForm.isActive}
                      onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                      style={{ width: 16, height: 16 }}
                    />
                    <span className="form-label" style={{ margin: 0 }}>Account Active</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEditUser(null)}>Cancel</button>
                <button
                  type="submit"
                  className={`btn btn-primary ${saving ? 'btn-loading' : ''}`}
                  disabled={saving}
                >
                  {saving ? '' : 'Update User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

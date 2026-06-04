import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { validateProfileForm, validateChangePasswordForm, getPasswordStrength } from '../utils/validate';
import toast from 'react-hot-toast';

/* ─── Small reusable section card ───────────────────────────────────────── */
function Section({ icon, title, subtitle, children }) {
  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="card-header">
        <div>
          <span className="card-title">{icon} {title}</span>
          {subtitle && <p style={{ fontSize: '.8rem', color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>}
        </div>
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

/* ─── Update Profile ─────────────────────────────────────────────────────── */
function UpdateProfileForm({ user, onUpdated }) {
  const [form, setForm] = useState({
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => {
    setForm({ ...form, [f]: e.target.value });
    if (errors[f]) setErrors((prev) => { const n = { ...prev }; delete n[f]; return n; });
  };

  const validate = () => {
    const errs = validateProfileForm(form);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const { user: updated, message } = await api.updateProfile(form);
      toast.success(message || 'Profile updated');
      onUpdated(updated);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">First Name</label>
          <input
            className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
            value={form.firstName}
            onChange={set('firstName')}
            placeholder="John"
          />
          {errors.firstName && <span className="form-error">{errors.firstName}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Last Name</label>
          <input
            className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
            value={form.lastName}
            onChange={set('lastName')}
            placeholder="Doe"
          />
          {errors.lastName && <span className="form-error">{errors.lastName}</span>}
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Email Address</label>
        <input
          className={`form-control ${errors.email ? 'is-invalid' : ''}`}
          type="email"
          value={form.email}
          onChange={set('email')}
          placeholder="you@company.com"
        />
        {errors.email && <span className="form-error">{errors.email}</span>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="submit"
          className={`btn btn-primary ${saving ? 'btn-loading' : ''}`}
          disabled={saving}
        >
          {saving ? '' : '💾 Save Changes'}
        </button>
      </div>
    </form>
  );
}

/* ─── Change Password ────────────────────────────────────────────────────── */
function ChangePasswordForm({ onPasswordChanged }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const validate = () => {
    const errs = validateChangePasswordForm(form);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const { message } = await api.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success(message);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onPasswordChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const pwType = showPw ? 'text' : 'password';

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        After changing your password you'll be logged out and need to sign in again.
      </div>

      <div className="form-group">
        <label className="form-label">Current Password</label>
        <div className="input-password">
          <input
            className={`form-control ${errors.currentPassword ? 'is-invalid' : ''}`}
            type={pwType}
            value={form.currentPassword}
            onChange={set('currentPassword')}
            placeholder="Your current password"
            autoComplete="current-password"
          />
          <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
            {showPw ? '🙈' : '👁️'}
          </button>
        </div>
        {errors.currentPassword && <span className="form-error">{errors.currentPassword}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">New Password</label>
          <input
            className={`form-control ${errors.newPassword ? 'is-invalid' : ''}`}
            type={pwType}
            value={form.newPassword}
            onChange={set('newPassword')}
            placeholder="Min. 6 characters"
            autoComplete="new-password"
          />
          {errors.newPassword && <span className="form-error">{errors.newPassword}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Confirm New Password</label>
          <input
            className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
            type={pwType}
            value={form.confirmPassword}
            onChange={set('confirmPassword')}
            placeholder="Repeat new password"
            autoComplete="new-password"
          />
          {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
        </div>
      </div>

      {/* Password strength indicator */}
      {form.newPassword && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Password strength</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {[1, 2, 3, 4, 5].map((lvl) => {
              const strength = getStrength(form.newPassword);
              return (
                <div
                  key={lvl}
                  style={{
                    height: 4,
                    flex: 1,
                    borderRadius: 2,
                    background: lvl <= strength
                      ? strength <= 1 ? 'var(--danger)'
                        : strength === 2 ? 'var(--warning)'
                          : strength === 3 ? 'var(--accent)'
                            : strength === 4 ? '#2563eb'
                              : 'var(--success)'
                      : 'var(--border)',
                    transition: 'background .2s',
                  }}
                />
              );
            })}
          </div>
          <div style={{ fontSize: '.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {['', 'Very Weak', 'Weak', 'Fair', 'Good', 'Strong'][getStrength(form.newPassword)]}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="submit"
          className={`btn btn-danger ${saving ? 'btn-loading' : ''}`}
          disabled={saving}
        >
          {saving ? '' : '🔒 Change Password'}
        </button>
      </div>
    </form>
  );
}

function getStrength(pw) {
  return getPasswordStrength(pw);
}

/* ─── Main Profile Page ─────────────────────────────────────────────────── */
export default function Profile() {
  const { user, logout, setUser } = useAuth();
  const [currentUser, setCurrentUser] = useState(user);

  const handleProfileUpdated = (updated) => {
    setCurrentUser(updated);
    setUser(updated); // keep sidebar / topbar in sync
  };

  const handlePasswordChanged = async () => {
    // Password change invalidates the token — force logout
    await logout();
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">Manage your personal information and account security.</p>
        </div>
      </div>

      {/* Account overview card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'var(--primary)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.6rem', fontWeight: 700, flexShrink: 0, textTransform: 'uppercase',
              boxShadow: '0 4px 12px rgba(230,57,70,.3)',
            }}>
              {currentUser?.firstName?.[0]}{currentUser?.lastName?.[0]}
            </div>
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--secondary)' }}>
                {currentUser?.firstName} {currentUser?.lastName}
              </div>
              <div style={{ fontSize: '.875rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                {currentUser?.email}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className={`badge badge-${currentUser?.role}`}>{currentUser?.role}</span>
                {currentUser?.company?.name && (
                  <span style={{ fontSize: '.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    🏢 {currentUser.company.name}
                  </span>
                )}
                <span style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>
                  Member since {new Date(currentUser?.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Update profile info */}
      <Section
        icon="👤"
        title="Personal Information"
        subtitle="Update your name and email address."
      >
        <UpdateProfileForm user={currentUser} onUpdated={handleProfileUpdated} />
      </Section>

      {/* Change password */}
      <Section
        icon="🔒"
        title="Change Password"
        subtitle="Use a strong, unique password. You'll be signed out after changing it."
      >
        <ChangePasswordForm onPasswordChanged={handlePasswordChanged} />
      </Section>
    </>
  );
}

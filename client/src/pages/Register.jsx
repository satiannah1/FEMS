import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { validateRegisterForm } from '../utils/validate';
import toast from 'react-hot-toast';
import './Auth.css';

const emptyForm = { firstName: '', lastName: '', email: '', password: '', confirmPassword: '' };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const set = (field) => (e) => {
    const updated = { ...form, [field]: e.target.value };
    setForm(updated);
    // Clear error for the field as user types
    if (errors[field]) setErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateRegisterForm(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      toast.success('Account created! Welcome aboard.');
      navigate('/');
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-logo"><span className="auth-logo-icon">🔥</span></div>
        <h1 className="auth-title">TWZ Ltd</h1>
        <p className="auth-subtitle">Fire Extinguisher Management System</p>
        <h2 className="auth-heading">Create your account</h2>

        {errors.submit && <div className="alert alert-error">⚠ {errors.submit}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                placeholder="John"
                value={form.firstName}
                onChange={set('firstName')}
                autoFocus
                maxLength={50}
              />
              {errors.firstName && <span className="form-error">⚠ {errors.firstName}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                placeholder="Doe"
                value={form.lastName}
                onChange={set('lastName')}
                maxLength={50}
              />
              {errors.lastName && <span className="form-error">⚠ {errors.lastName}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              type="email"
              placeholder="you@gmail.com"
              value={form.email}
              onChange={set('email')}
              maxLength={254}
            />
            {errors.email && <span className="form-error">⚠ {errors.email}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-password">
                <input
                  className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Min. 6 characters"
                  value={form.password}
                  onChange={set('password')}
                  maxLength={128}
                  autoComplete="new-password"
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
                  {showPw ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <span className="form-error">⚠ {errors.password}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input
                className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                type={showPw ? 'text' : 'password'}
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                maxLength={128}
                autoComplete="new-password"
              />
              {errors.confirmPassword && <span className="form-error">⚠ {errors.confirmPassword}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-control" disabled>
              <option value="user">User — view statuses &amp; notifications</option>
            </select>
            <p style={{ fontSize: '.78rem', color: 'var(--text-muted)', marginTop: 6 }}>
              Admin and Inspector accounts are created by a system administrator.
            </p>
          </div>

          <div className="role-hint">
            <span className="badge badge-user">user</span>
            <span className="role-hint-text">View extinguisher statuses and receive notifications.</span>
          </div>

          <button
            type="submit"
            className={`btn btn-primary btn-lg auth-submit ${loading ? 'btn-loading' : ''}`}
            disabled={loading}
          >
            {loading ? '' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

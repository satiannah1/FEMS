import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import toast from 'react-hot-toast';
import './Auth.css';

const STEP = { EMAIL: 'email', TOKEN: 'token', DONE: 'done' };

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(STEP.EMAIL);

  const [email, setEmail] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const [form, setForm] = useState({ resetToken: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [resetting, setResetting] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    const qEmail = searchParams.get('email');
    const qToken = searchParams.get('token');
    if (qEmail) setEmail(qEmail);
    if (qEmail && qToken) {
      setForm((f) => ({ ...f, resetToken: qToken }));
      setStep(STEP.TOKEN);
    }
  }, [searchParams]);

  const handleRequestToken = async (e) => {
    e?.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    setRequesting(true);
    try {
      const res = await api.forgotPassword({ email: email.trim() });
      setEmailSent(Boolean(res.emailSent));
      toast.success(res.message);
      setStep(STEP.TOKEN);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRequesting(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.resetToken.trim()) e.resetToken = 'Reset code is required';
    if (!form.newPassword) e.newPassword = 'New password is required';
    else if (form.newPassword.length < 6) e.newPassword = 'Must be at least 6 characters';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password';
    else if (form.confirmPassword !== form.newPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setResetting(true);
    try {
      const { message } = await api.resetPassword({
        email: email.trim(),
        resetToken: form.resetToken.trim(),
        newPassword: form.newPassword,
      });
      toast.success(message);
      setStep(STEP.DONE);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setResetting(false);
    }
  };

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });
  const pwType = showPw ? 'text' : 'password';

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo-icon">🔥</span>
        </div>
        <h1 className="auth-title">TWZ Ltd</h1>
        <p className="auth-subtitle">Fire Extinguisher Management System</p>

        {step === STEP.EMAIL && (
          <>
            <h2 className="auth-heading">Forgot your password?</h2>
            <p style={{ fontSize: '.875rem', color: 'var(--text-muted)', marginBottom: 20 }}>
              Enter your registered email. We will send a 6-digit reset code to your inbox.
            </p>
            <form onSubmit={handleRequestToken}>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input
                  className="form-control"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className={`btn btn-primary btn-lg auth-submit ${requesting ? 'btn-loading' : ''}`}
                disabled={requesting}
              >
                {requesting ? '' : 'Send Reset Code'}
              </button>
            </form>
          </>
        )}

        {step === STEP.TOKEN && (
          <>
            <h2 className="auth-heading">Reset your password</h2>

            {emailSent ? (
              <div className="alert alert-success" style={{ marginBottom: 16 }}>
                A reset code was sent to <strong>{email}</strong>. Check your inbox (and spam folder).
              </div>
            ) : (
              <div className="alert alert-warning" style={{ marginBottom: 16 }}>
                If SMTP is not configured on the server, ask your administrator to check server logs for the dev code.
              </div>
            )}

            <form onSubmit={handleResetPassword} noValidate>
              <div className="form-group">
                <label className="form-label">6-digit code from email</label>
                <input
                  className={`form-control ${errors.resetToken ? 'is-invalid' : ''}`}
                  placeholder="000000"
                  value={form.resetToken}
                  onChange={set('resetToken')}
                  maxLength={6}
                  style={{ letterSpacing: '0.2em', fontWeight: 700, fontSize: '1.1rem', textAlign: 'center' }}
                  autoFocus
                />
                {errors.resetToken && <span className="form-error">{errors.resetToken}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <div className="input-password">
                    <input
                      className={`form-control ${errors.newPassword ? 'is-invalid' : ''}`}
                      type={pwType}
                      placeholder="Min. 6 characters"
                      value={form.newPassword}
                      onChange={set('newPassword')}
                      autoComplete="new-password"
                    />
                    <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
                      {showPw ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {errors.newPassword && <span className="form-error">{errors.newPassword}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input
                    className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                    type={pwType}
                    placeholder="Repeat password"
                    value={form.confirmPassword}
                    onChange={set('confirmPassword')}
                    autoComplete="new-password"
                  />
                  {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStep(STEP.EMAIL)}>
                  ← Back
                </button>
                <button
                  type="submit"
                  className={`btn btn-primary ${resetting ? 'btn-loading' : ''}`}
                  style={{ flex: 2 }}
                  disabled={resetting}
                >
                  {resetting ? '' : 'Reset Password'}
                </button>
              </div>
            </form>

            <div style={{ marginTop: 14, textAlign: 'center' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleRequestToken} disabled={requesting}>
                Resend code
              </button>
            </div>
          </>
        )}

        {step === STEP.DONE && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>✅</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--secondary)', marginBottom: 8 }}>
              Password Reset Successfully
            </h2>
            <p style={{ fontSize: '.875rem', color: 'var(--text-muted)', marginBottom: 24 }}>
              You can now sign in with your new password.
            </p>
            <button className="btn btn-primary btn-lg auth-submit" onClick={() => navigate('/login')}>
              Go to Sign In
            </button>
          </div>
        )}

        {step !== STEP.DONE && (
          <p className="auth-footer">
            Remember your password? <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        )}
      </div>
    </div>
  );
}

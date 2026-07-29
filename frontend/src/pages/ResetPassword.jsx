import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/client';
import { IconMark, IconAlert } from '../components/icons';
import '../styles/login.css';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('This reset link is missing its token. Request a new one.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setError(err.message || 'That reset link is invalid or has expired.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-mark"><IconMark style={{ color: '#fff' }} /></div>
          <span className="login-brand-name">AssetTrack</span>
        </div>

        {done ? (
          <>
            <h1 className="login-heading">Password reset</h1>
            <p className="login-subheading">Taking you to sign in&hellip;</p>
          </>
        ) : (
          <>
            <h1 className="login-heading">Set a new password</h1>
            <p className="login-subheading">Choose a new password for your account.</p>

            {error && (
              <div className="form-banner">
                <IconAlert />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="field-group">
                <label className="field-label" htmlFor="password">New password</label>
                <input
                  id="password"
                  className={`field-input${error ? ' has-error' : ''}`}
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="confirm">Confirm new password</label>
                <input
                  id="confirm"
                  className={`field-input${error ? ' has-error' : ''}`}
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>

              <button className="btn-primary" type="submit" disabled={submitting}>
                {submitting && <span className="spinner" />}
                {submitting ? 'Resetting' : 'Reset password'}
              </button>
            </form>
          </>
        )}

        <div className="login-footnote">
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}

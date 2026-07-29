import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconMark, IconAlert } from '../components/icons';
import '../styles/login.css';

const HOME_BY_ROLE = {
  Admin: '/admin',
  'Asset Manager': '/asset-manager',
  Employee: '/employee'
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError('Enter both your username/email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password);
      navigate(HOME_BY_ROLE[user.role] || '/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-mark">
            <IconMark style={{ color: '#fff' }} />
          </div>
          <span className="login-brand-name">AssetTrack</span>
        </div>

        <h1 className="login-heading">Sign in</h1>
        <p className="login-subheading">Use your organization credentials to continue.</p>

        {error && (
          <div className="form-banner">
            <IconAlert />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label className="field-label" htmlFor="identifier">Username or email</label>
            <input
              id="identifier"
              className={`field-input${error ? ' has-error' : ''}`}
              type="text"
              autoComplete="username"
              placeholder="e.g. admin or you@company.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="password">Password</label>
            <input
              id="password"
              className={`field-input${error ? ' has-error' : ''}`}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div style={{ textAlign: 'right', marginTop: 'var(--sp-2)' }}>
              <Link to="/forgot-password" style={{ fontSize: 'var(--fs-sm)', color: 'var(--navy-600)' }}>
                Forgot password?
              </Link>
            </div>
          </div>

          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting && <span className="spinner" />}
            {submitting ? 'Signing in' : 'Sign in'}
          </button>
        </form>

        <div className="login-footnote">
          Access is provisioned by your Admin. Contact IT if you don't have an account.
        </div>
      </div>
    </div>
  );
}

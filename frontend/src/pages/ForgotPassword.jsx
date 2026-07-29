import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/client';
import { IconMark, IconAlert } from '../components/icons';
import '../styles/login.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      // Backend always returns the same success message whether or not
      // the email is registered - don't let the UI reveal that either.
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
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

        {submitted ? (
          <>
            <h1 className="login-heading">Check your email</h1>
            <p className="login-subheading">
              If an account exists for <strong>{email}</strong>, we've sent a link to reset your password.
              It's valid for 1 hour.
            </p>
          </>
        ) : (
          <>
            <h1 className="login-heading">Reset your password</h1>
            <p className="login-subheading">Enter your email and we'll send you a reset link.</p>

            {error && (
              <div className="form-banner">
                <IconAlert />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="field-group">
                <label className="field-label" htmlFor="email">Email</label>
                <input
                  id="email"
                  className={`field-input${error ? ' has-error' : ''}`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button className="btn-primary" type="submit" disabled={submitting}>
                {submitting && <span className="spinner" />}
                {submitting ? 'Sending' : 'Send reset link'}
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

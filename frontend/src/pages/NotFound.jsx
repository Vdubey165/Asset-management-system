import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="login-screen">
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Page not found</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: 20 }}>
          The page you're looking for doesn't exist.
        </p>
        <Link to="/login" className="btn-ghost" style={{ display: 'inline-flex' }}>
          Back to sign in
        </Link>
      </div>
    </div>
  );
}

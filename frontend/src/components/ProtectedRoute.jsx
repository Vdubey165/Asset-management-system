import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const HOME_BY_ROLE = {
  Admin: '/admin',
  'Asset Manager': '/asset-manager',
  Employee: '/employee'
};

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, checkingSession } = useAuth();

  if (checkingSession) {
    return <div className="full-screen-loader">Loading&hellip;</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Logged in, but wrong role for this page - send them to their own dashboard
    // instead of showing a raw 403.
    return <Navigate to={HOME_BY_ROLE[user.role] || '/login'} replace />;
  }

  return children;
}

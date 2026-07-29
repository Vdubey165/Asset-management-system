import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconLogout } from './icons';
import ChangePasswordModal from './ChangePasswordModal';

const ROLE_CLASS = {
  Admin: 'admin',
  'Asset Manager': 'manager',
  Employee: 'employee'
};

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export default function Topbar({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [changePwOpen, setChangePwOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <div className="topbar-title">{title}</div>
      <div className="topbar-user">
        <span className={`role-chip ${ROLE_CLASS[user?.role] || ''}`}>{user?.role}</span>
        <div className="user-avatar">{initials(user?.fullName)}</div>
        <div className="user-meta">
          <span className="user-name">{user?.fullName}</span>
          <span className="user-username">@{user?.username}</span>
        </div>
        <button className="btn-ghost" onClick={() => setChangePwOpen(true)}>
          Change password
        </button>
        <button className="btn-ghost" onClick={handleLogout}>
          <IconLogout />
          Sign out
        </button>
      </div>
      {changePwOpen && <ChangePasswordModal onClose={() => setChangePwOpen(false)} />}
    </header>
  );
}

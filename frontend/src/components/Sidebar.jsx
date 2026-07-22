import { NavLink } from 'react-router-dom';
import { IconMark, IconGrid, IconUsers, IconClock, IconFolder, IconSettings, IconMonitor } from './icons';

const NAV_BY_ROLE = {
  Admin: [
    { to: '/admin', label: 'Overview', icon: IconGrid, end: true },
    { to: '/admin/users', label: 'Users', icon: IconUsers },
    { to: '/admin/activity', label: 'Login Activity', icon: IconClock }
  ],
  'Asset Manager': [
    { to: '/asset-manager', label: 'Overview', icon: IconGrid, end: true },
    { to: '/asset-manager/assets', label: 'Assets', icon: IconMonitor }
  ],
  Employee: [
    { to: '/employee', label: 'Overview', icon: IconGrid, end: true },
    { to: '/employee/assets', label: 'My Assets', icon: IconFolder }
  ]
};

export default function Sidebar({ role }) {
  const items = NAV_BY_ROLE[role] || [];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">
          <IconMark />
        </div>
        <span className="sidebar-brand-name">AssetTrack</span>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menu</div>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <item.icon />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">Asset Database Management System</div>
    </aside>
  );
}

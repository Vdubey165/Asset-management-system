import { NavLink } from 'react-router-dom';
import { IconMark, IconGrid, IconUsers, IconClock, IconFolder, IconMonitor, IconWrench, IconInbox, IconListChecks, IconKey } from '../../../frontend/src/components/icons';

const NAV_BY_ROLE = {
  Admin: [
    { to: '/admin', label: 'Overview', icon: IconGrid, end: true },
    { to: '/admin/assets', label: 'Assets', icon: IconMonitor },
    { to: '/admin/licenses', label: 'Licenses', icon: IconKey },
    { to: '/admin/catalog', label: 'Catalog', icon: IconFolder },
    { to: '/admin/maintenance', label: 'Maintenance', icon: IconWrench },
    { to: '/admin/requests', label: 'Requests', icon: IconInbox },
    { to: '/admin/users', label: 'Users', icon: IconUsers },
    { to: '/admin/activity', label: 'Login Activity', icon: IconClock },
    { to: '/admin/audit-log', label: 'Audit Log', icon: IconListChecks }
  ],
  'Asset Manager': [
    { to: '/asset-manager', label: 'Overview', icon: IconGrid, end: true },
    { to: '/asset-manager/assets', label: 'Assets', icon: IconMonitor },
    { to: '/asset-manager/licenses', label: 'Licenses', icon: IconKey },
    { to: '/asset-manager/maintenance', label: 'Maintenance', icon: IconWrench },
    { to: '/asset-manager/requests', label: 'Requests', icon: IconInbox }
  ],
  Employee: [
    { to: '/employee', label: 'Overview', icon: IconGrid, end: true },
    { to: '/employee/assets', label: 'My Assets', icon: IconFolder },
    { to: '/employee/licenses', label: 'My Licenses', icon: IconKey },
    { to: '/employee/maintenance', label: 'Report Issue', icon: IconWrench },
    { to: '/employee/requests', label: 'Requests', icon: IconInbox }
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

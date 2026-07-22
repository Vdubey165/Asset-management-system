import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { StatCard } from '../components/StatCard';
import { EmptyState } from '../components/StatCard';
import { IconMonitor } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/client';
import '../styles/dashboard.css';

export default function AssetManagerDashboard() {
  const { user } = useAuth();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    dashboardApi.assetManager().finally(() => setLoaded(true));
  }, []);

  return (
    <div className="app-shell">
      <Sidebar role="Asset Manager" />
      <div className="main-col">
        <Topbar title="Overview" />
        <main className="content">
          <div className="page-eyebrow">Asset Manager</div>
          <h1 className="page-heading">Welcome, {user?.fullName?.split(' ')[0]}</h1>
          <p className="page-subheading">Track inventory, assignments, and asset status.</p>

          <div className="stat-grid">
            <StatCard label="Total assets" value="0" note="Awaiting Task 2" />
            <StatCard label="Assigned" value="0" accent="green" />
            <StatCard label="In maintenance" value="0" accent="amber" />
            <StatCard label="Retired" value="0" accent="red" />
          </div>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Asset inventory</span>
              <span className="panel-meta">{loaded ? 'Module pending' : 'Loading…'}</span>
            </div>
            <EmptyState
              icon={IconMonitor}
              title="Asset inventory isn't set up yet"
              body="Printers, desktops, and other equipment will show up here once the Assets module (Task 2) is built."
            />
          </div>
        </main>
      </div>
    </div>
  );
}

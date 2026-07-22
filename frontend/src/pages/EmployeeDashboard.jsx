import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { EmptyState } from '../components/StatCard';
import { IconFolder } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/client';
import '../styles/dashboard.css';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    dashboardApi.employee().finally(() => setLoaded(true));
  }, []);

  return (
    <div className="app-shell">
      <Sidebar role="Employee" />
      <div className="main-col">
        <Topbar title="Overview" />
        <main className="content">
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-heading">Welcome, {user?.fullName?.split(' ')[0]}</h1>
          <p className="page-subheading">Equipment assigned to you will appear here.</p>

          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">My assets</span>
              <span className="panel-meta">{loaded ? '0 assigned' : 'Loading…'}</span>
            </div>
            <EmptyState
              icon={IconFolder}
              title="No assets assigned yet"
              body="Once your Asset Manager assigns you equipment, it'll be listed here with its ID, type, and status."
            />
          </div>
        </main>
      </div>
    </div>
  );
}

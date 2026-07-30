import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../../frontend-latest/src/context/AuthContext';
import ProtectedRoute from '../../frontend-latest/src/components/ProtectedRoute';
import Login from '../../frontend-latest/src/pages/Login';
import ForgotPassword from '../../frontend-latest/src/pages/ForgotPassword';
import ResetPassword from '../../frontend-latest/src/pages/ResetPassword';
import AdminDashboard from '../../frontend-latest/src/pages/AdminDashboard';
import AdminUsers from '../../frontend-latest/src/pages/AdminUsers';
import AdminActivity from '../../frontend-latest/src/pages/AdminActivity';
import AssetManagerDashboard from '../../frontend-latest/src/pages/AssetManagerDashboard';
import EmployeeDashboard from '../../frontend-latest/src/pages/EmployeeDashboard';
import AssetInventory from './pages/AssetInventory';
import SoftwareLicenses from './pages/SoftwareLicenses';
import CatalogSetup from '../../frontend-latest/src/pages/CatalogSetup';
import MaintenanceTickets from '../../frontend-latest/src/pages/MaintenanceTickets';
import AssetRequests from '../../frontend-latest/src/pages/AssetRequests';
import AuditLogViewer from '../../frontend-latest/src/pages/AuditLogViewer';
import NotFound from '../../frontend-latest/src/pages/NotFound';

// Small helper so each role's routes stay declarative instead of
// repeating the same ProtectedRoute wrapper by hand for every path.
function guarded(roles, element) {
  return <ProtectedRoute allowedRoles={roles}>{element}</ProtectedRoute>;
}

const ADMIN = ['Admin'];
const MANAGERS = ['Admin', 'Asset Manager'];
const ANY = ['Admin', 'Asset Manager', 'Employee'];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Admin */}
          <Route path="/admin" element={guarded(ADMIN, <AdminDashboard />)} />
          <Route path="/admin/users" element={guarded(ADMIN, <AdminUsers />)} />
          <Route path="/admin/activity" element={guarded(ADMIN, <AdminActivity />)} />
          <Route path="/admin/assets" element={guarded(ADMIN, <AssetInventory />)} />
          <Route path="/admin/licenses" element={guarded(ADMIN, <SoftwareLicenses />)} />
          <Route path="/admin/catalog" element={guarded(ADMIN, <CatalogSetup />)} />
          <Route path="/admin/maintenance" element={guarded(ADMIN, <MaintenanceTickets />)} />
          <Route path="/admin/requests" element={guarded(ADMIN, <AssetRequests />)} />
          <Route path="/admin/audit-log" element={guarded(ADMIN, <AuditLogViewer />)} />

          {/* Asset Manager */}
          <Route path="/asset-manager" element={guarded(MANAGERS, <AssetManagerDashboard />)} />
          <Route path="/asset-manager/assets" element={guarded(MANAGERS, <AssetInventory />)} />
          <Route path="/asset-manager/licenses" element={guarded(MANAGERS, <SoftwareLicenses />)} />
          <Route path="/asset-manager/maintenance" element={guarded(MANAGERS, <MaintenanceTickets />)} />
          <Route path="/asset-manager/requests" element={guarded(MANAGERS, <AssetRequests />)} />

          {/* Employee */}
          <Route path="/employee" element={guarded(ANY, <EmployeeDashboard />)} />
          <Route path="/employee/assets" element={guarded(ANY, <EmployeeDashboard />)} />
          <Route path="/employee/licenses" element={guarded(ANY, <SoftwareLicenses />)} />
          <Route path="/employee/maintenance" element={guarded(ANY, <MaintenanceTickets />)} />
          <Route path="/employee/requests" element={guarded(ANY, <AssetRequests />)} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

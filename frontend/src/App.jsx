import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ApplyLeave from './pages/ApplyLeave';
import MyLeaves from './pages/MyLeaves';
import Approvals from './pages/Approvals';
import UserManagement from './pages/UserManagement';
import { Loader2 } from 'lucide-react';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-100"><Loader2 size={32} className="animate-spin text-brand-500" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <Loader2 size={36} className="animate-spin text-brand-500 mx-auto mb-4" />
          <p className="text-slate-500 text-sm font-medium">Loading LeaveFlow...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="apply-leave" element={<ProtectedRoute roles={['EMPLOYEE', 'MANAGER', 'ASSIGNED']}><ApplyLeave /></ProtectedRoute>} />
        <Route path="my-leaves" element={<ProtectedRoute roles={['EMPLOYEE', 'MANAGER', 'ASSIGNED']}><MyLeaves /></ProtectedRoute>} />
        <Route path="approvals" element={<ProtectedRoute roles={['HR', 'MANAGER', 'ASSIGNED']}><Approvals /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute roles={['HR']}><UserManagement /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarPlus,
  ClipboardCheck,
  Users,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Shield,
  Briefcase,
  User,
  KeyRound,
} from 'lucide-react';

const roleConfig = {
  HR: { color: '#7c3aed', bg: '#f5f3ff', icon: Shield, label: 'HR Admin' },
  MANAGER: { color: '#2563eb', bg: '#eff6ff', icon: Briefcase, label: 'Manager' },
  ASSIGNED: { color: '#d97706', bg: '#fffbeb', icon: KeyRound, label: 'Assigned' },
  EMPLOYEE: { color: '#059669', bg: '#ecfdf5', icon: User, label: 'Employee' },
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['HR', 'MANAGER', 'EMPLOYEE', 'ASSIGNED'] },
    { to: '/apply-leave', icon: CalendarPlus, label: 'Apply Leave', roles: ['EMPLOYEE', 'MANAGER', 'ASSIGNED'] },
    { to: '/my-leaves', icon: ClipboardCheck, label: 'My Leaves', roles: ['EMPLOYEE', 'MANAGER', 'ASSIGNED'] },
    { to: '/approvals', icon: ClipboardCheck, label: 'Approvals', roles: ['HR', 'MANAGER', 'ASSIGNED'] },
    { to: '/users', icon: Users, label: 'User Management', roles: ['HR'] },
  ].filter((item) => item.roles.includes(user?.role));

  const rc = roleConfig[user?.role] || roleConfig.EMPLOYEE;
  const RoleIcon = rc.icon;

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[272px] bg-slate-900 flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center">
                <CalendarPlus size={18} className="text-white" />
              </div>
              <div>
                <h1 className="text-white font-display font-bold text-base leading-tight">LeaveFlow</h1>
                <p className="text-slate-500 text-[11px] font-medium tracking-wide uppercase">Management</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* User info */}
        <div className="mx-4 mb-4 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: rc.bg, color: rc.color }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold truncate">{user?.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <RoleIcon size={11} style={{ color: rc.color }} />
                <span className="text-[11px] font-semibold tracking-wide" style={{ color: rc.color }}>{rc.label}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          <p className="text-slate-600 text-[10px] font-bold tracking-widest uppercase px-3 mb-2 mt-2">Menu</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon size={18} className={isActive ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300'} />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight size={14} className="text-brand-400" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all w-full"
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100"
            >
              <Menu size={20} className="text-slate-600" />
            </button>
            <div className="hidden lg:block" />
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">{user?.email}</span>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: rc.bg, color: rc.color }}>
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

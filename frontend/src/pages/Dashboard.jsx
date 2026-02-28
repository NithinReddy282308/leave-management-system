import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { leaveAPI } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock, CheckCircle, XCircle, CalendarDays, Users, TrendingUp,
  ArrowRight, CalendarPlus, AlertCircle, Loader2
} from 'lucide-react';

const statColors = {
  pending: { bg: 'bg-amber-50', border: 'border-amber-200', icon: 'text-amber-500', text: 'text-amber-700' },
  approved: { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: 'text-emerald-500', text: 'text-emerald-700' },
  rejected: { bg: 'bg-red-50', border: 'border-red-200', icon: 'text-red-500', text: 'text-red-700' },
  total: { bg: 'bg-brand-50', border: 'border-brand-200', icon: 'text-brand-500', text: 'text-brand-700' },
  action: { bg: 'bg-violet-50', border: 'border-violet-200', icon: 'text-violet-500', text: 'text-violet-700' },
  users: { bg: 'bg-slate-50', border: 'border-slate-200', icon: 'text-slate-500', text: 'text-slate-700' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const promises = [leaveAPI.getStats()];

      // For approvers, fetch pending leaves for the dashboard
      if (user.role === 'HR' || user.role === 'MANAGER' || user.role === 'ASSIGNED') {
        promises.push(leaveAPI.getPending());
      }

      // Fetch user's own leaves (for employees, managers, assigned)
      if (user.role !== 'HR') {
        promises.push(leaveAPI.getMyLeaves({ limit: 5 }));
      } else {
        promises.push(leaveAPI.getAll({ limit: 5 }));
      }

      const results = await Promise.all(promises);

      setStats(results[0].data);

      if (user.role === 'HR' || user.role === 'MANAGER' || user.role === 'ASSIGNED') {
        setPendingLeaves(results[1].data.leaves || []);
        setRecentLeaves(results[2]?.data?.leaves || []);
      } else {
        setRecentLeaves(results[1]?.data?.leaves || []);
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-brand-500" />
      </div>
    );
  }

  const statCards = [];
  if (stats) {
    statCards.push(
      { label: 'Total Requests', value: stats.total || 0, icon: CalendarDays, theme: 'total', link: user.role === 'HR' ? '/approvals' : '/my-leaves' },
      { label: 'Pending', value: stats.pending || 0, icon: Clock, theme: 'pending', link: user.role === 'EMPLOYEE' ? '/my-leaves' : '/approvals' },
      { label: 'Approved', value: stats.approved || 0, icon: CheckCircle, theme: 'approved', link: user.role === 'HR' ? '/approvals' : '/my-leaves' },
      { label: 'Rejected', value: stats.rejected || 0, icon: XCircle, theme: 'rejected', link: user.role === 'HR' ? '/approvals' : '/my-leaves' },
    );
    if (stats.pendingMyApproval !== undefined) {
      statCards.push({ label: 'Needs My Action', value: stats.pendingMyApproval, icon: AlertCircle, theme: 'action', link: '/approvals' });
    }
    if (stats.totalUsers !== undefined) {
      statCards.push({ label: 'Total Users', value: stats.totalUsers, icon: Users, theme: 'users', link: '/users' });
    }
    if (stats.teamSize !== undefined) {
      statCards.push({ label: 'Team Size', value: stats.teamSize, icon: Users, theme: 'users', link: '/approvals' });
    }
    if (stats.totalDaysUsed !== undefined) {
      statCards.push({ label: 'Days Used', value: stats.totalDaysUsed, icon: TrendingUp, theme: 'total', link: '/my-leaves' });
    }
  }

  const greetingTime = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';

  return (
    <div className="animate-fade-in space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Good {greetingTime}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">Here&apos;s your leave management overview</p>
        </div>
        {user?.role !== 'HR' && (
          <Link to="/apply-leave" className="btn-primary">
            <CalendarPlus size={16} />
            Apply Leave
          </Link>
        )}
      </div>

      {/* Stats Grid — now clickable */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const theme = statColors[card.theme];
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              onClick={() => navigate(card.link)}
              className={`card p-5 ${theme.bg} border ${theme.border} cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white shadow-sm">
                  <Icon size={18} className={theme.icon} />
                </div>
                <ArrowRight size={14} className="text-slate-300" />
              </div>
              <p className={`text-2xl font-display font-bold ${theme.text}`}>{card.value}</p>
              <p className="text-slate-500 text-xs font-medium mt-1">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* Pending Approvals (for Manager/Assigned/HR) */}
      {(user?.role === 'MANAGER' || user?.role === 'ASSIGNED' || user?.role === 'HR') && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle size={18} className="text-violet-500" />
              Pending Your Approval ({pendingLeaves.length})
            </h3>
            <Link to="/approvals" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {pendingLeaves.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <CheckCircle size={36} className="mx-auto mb-2 text-emerald-300" />
              <p className="text-sm font-medium">No pending approvals — all caught up!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingLeaves.slice(0, 5).map((leave) => (
                <Link
                  key={leave._id}
                  to="/approvals"
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-violet-50 flex items-center justify-center text-xs font-bold text-violet-600 shrink-0">
                    {leave.userId?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-semibold text-slate-700 truncate">{leave.userId?.name}</span>
                      <span className="badge-role">{leave.leaveType}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(leave.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      {' → '}
                      {new Date(leave.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      <span className="text-slate-400 ml-1">· {leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}</span>
                    </p>
                  </div>
                  <span className="badge-pending">PENDING</span>
                  <ArrowRight size={14} className="text-slate-300 shrink-0" />
                </Link>
              ))}
              {pendingLeaves.length > 5 && (
                <Link to="/approvals" className="block text-center text-sm text-brand-600 font-medium py-2 hover:underline">
                  +{pendingLeaves.length - 5} more pending requests
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Actions + Recent Leaves */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="card p-6">
          <h3 className="font-display font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="space-y-2">
            {user?.role !== 'HR' && (
              <Link to="/apply-leave" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center">
                  <CalendarPlus size={16} className="text-brand-500" />
                </div>
                <span className="text-sm font-medium text-slate-700 flex-1">Apply for Leave</span>
                <ArrowRight size={14} className="text-slate-400 group-hover:text-brand-500 transition-colors" />
              </Link>
            )}
            {user?.role !== 'EMPLOYEE' && (
              <Link to="/approvals" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center">
                  <CheckCircle size={16} className="text-violet-500" />
                </div>
                <span className="text-sm font-medium text-slate-700 flex-1">Review Approvals</span>
                <ArrowRight size={14} className="text-slate-400 group-hover:text-violet-500 transition-colors" />
              </Link>
            )}
            {user?.role === 'HR' && (
              <Link to="/users" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <Users size={16} className="text-emerald-500" />
                </div>
                <span className="text-sm font-medium text-slate-700 flex-1">Manage Users</span>
                <ArrowRight size={14} className="text-slate-400 group-hover:text-emerald-500 transition-colors" />
              </Link>
            )}
            {user?.role !== 'HR' && (
              <Link to="/my-leaves" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group">
                <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                  <CalendarDays size={16} className="text-amber-500" />
                </div>
                <span className="text-sm font-medium text-slate-700 flex-1">My Leave History</span>
                <ArrowRight size={14} className="text-slate-400 group-hover:text-amber-500 transition-colors" />
              </Link>
            )}
          </div>
        </div>

        {/* Recent Leaves */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-slate-900">
              {user?.role === 'HR' ? 'All Recent Requests' : 'My Recent Leaves'}
            </h3>
            <Link to={user?.role === 'HR' ? '/approvals' : '/my-leaves'} className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recentLeaves.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CalendarDays size={40} className="mx-auto mb-3 opacity-50" />
              <p className="text-sm font-medium">No leave requests yet</p>
              {user?.role !== 'HR' && (
                <Link to="/apply-leave" className="btn-primary inline-flex mt-3 text-xs">
                  <CalendarPlus size={14} /> Apply Now
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {recentLeaves.map((leave) => (
                <Link
                  key={leave._id}
                  to={user?.role === 'HR' ? '/approvals' : '/my-leaves'}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {user?.role === 'HR' && (
                        <span className="text-sm font-semibold text-slate-700">{leave.userId?.name}</span>
                      )}
                      <span className="badge-role">{leave.leaveType}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(leave.startDate).toLocaleDateString()} — {new Date(leave.endDate).toLocaleDateString()}
                      <span className="text-slate-400 ml-1">· {leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}</span>
                    </p>
                  </div>
                  <span className={`badge-${leave.status.toLowerCase()}`}>{leave.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
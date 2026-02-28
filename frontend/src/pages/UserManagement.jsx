import { useState, useEffect } from 'react';
import { userAPI } from '../services/api';
import {
  Users, UserPlus, Search, Edit3, Trash2, Loader2, X, Save,
  Mail, Lock, Building2, ChevronDown, Shield, Briefcase, User, KeyRound,
  Eye, EyeOff, AlertCircle
} from 'lucide-react';

const roleOptions = [
  { value: 'EMPLOYEE', label: 'Employee', icon: User, color: '#059669' },
  { value: 'MANAGER', label: 'Manager', icon: Briefcase, color: '#2563eb' },
  { value: 'ASSIGNED', label: 'Assigned User', icon: KeyRound, color: '#d97706' },
  { value: 'HR', label: 'HR', icon: Shield, color: '#7c3aed' },
];

const emptyForm = { name: '', email: '', password: '', role: 'EMPLOYEE', managerId: '', assignedUserId: '', department: '' };

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [hierarchyOptions, setHierarchyOptions] = useState({ managers: [], assignedUsers: [] });
  const [feedback, setFeedback] = useState(null);

  useEffect(() => { fetchUsers(); fetchHierarchy(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await userAPI.getAll({ search: search || undefined });
      setUsers(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchHierarchy = async () => {
    try {
      const res = await userAPI.getHierarchyOptions();
      setHierarchyOptions(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => {
    setEditUser(null);
    setForm({ ...emptyForm });
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      managerId: u.managerId?._id || '',
      assignedUserId: u.assignedUserId?._id || '',
      department: u.department || '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      const payload = { ...form };
      if (!payload.password && editUser) delete payload.password;
      if (!payload.managerId) payload.managerId = null;
      if (!payload.assignedUserId) payload.assignedUserId = null;

      if (editUser) {
        await userAPI.update(editUser._id, payload);
        setFeedback({ type: 'success', message: 'User updated successfully' });
      } else {
        if (!payload.password) { setFormError('Password is required'); setFormLoading(false); return; }
        await userAPI.create(payload);
        setFeedback({ type: 'success', message: 'User created successfully' });
      }
      setShowModal(false);
      fetchUsers();
      fetchHierarchy();
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
    } finally { setFormLoading(false); }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Deactivate ${u.name}? They won't be able to login.`)) return;
    try {
      await userAPI.delete(u._id);
      setFeedback({ type: 'success', message: 'User deactivated' });
      fetchUsers();
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to deactivate' });
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  const getRoleConfig = (role) => roleOptions.find((r) => r.value === role) || roleOptions[0];

  return (
    <div className="animate-fade-in max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-3">
            <Users size={24} className="text-brand-500" /> User Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">Create and manage system users and their hierarchy</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><UserPlus size={16} /> Create User</button>
      </div>

      {feedback && (
        <div className={`mb-4 p-3 rounded-lg text-sm font-medium animate-fade-in ${
          feedback.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'
        }`}>{feedback.message}</div>
      )}

      {/* Search */}
      <div className="mb-5">
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" placeholder="Search by name or email..." />
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex items-center justify-center h-40"><Loader2 size={28} className="animate-spin text-brand-500" /></div>
      ) : users.length === 0 ? (
        <div className="card p-12 text-center">
          <Users size={48} className="mx-auto mb-4 text-slate-300" />
          <h3 className="font-display font-bold text-slate-700 mb-1">No users found</h3>
          <p className="text-slate-400 text-sm">{search ? 'Try a different search term' : 'Create your first user to get started'}</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">User</th>
                  <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">Role</th>
                  <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">Department</th>
                  <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">Manager</th>
                  <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">Status</th>
                  <th className="text-right text-xs font-semibold text-slate-400 uppercase tracking-wider p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const rc = getRoleConfig(u.role);
                  const RIcon = rc.icon;
                  return (
                    <tr key={u._id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: `${rc.color}15`, color: rc.color }}>
                            {u.name?.charAt(0)?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 text-sm">{u.name}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="badge-role flex items-center gap-1 w-fit"><RIcon size={11} />{u.role}</span>
                      </td>
                      <td className="p-4 text-sm text-slate-600">{u.department || '—'}</td>
                      <td className="p-4 text-sm text-slate-600">{u.managerId?.name || '—'}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(u)} className="p-2 rounded-lg hover:bg-brand-50 text-slate-400 hover:text-brand-500 transition-colors"><Edit3 size={15} /></button>
                          {u.role !== 'HR' && (
                            <button onClick={() => handleDelete(u)} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {users.map((u) => {
              const rc = getRoleConfig(u.role);
              const RIcon = rc.icon;
              return (
                <div key={u._id} className="card p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: `${rc.color}15`, color: rc.color }}>
                      {u.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{u.name}</p>
                      <p className="text-xs text-slate-400 truncate">{u.email}</p>
                    </div>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-slate-500">
                    <span className="badge-role flex items-center gap-1"><RIcon size={10} />{u.role}</span>
                    {u.department && <span>· {u.department}</span>}
                    {u.managerId?.name && <span>· Mgr: {u.managerId.name}</span>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(u)} className="btn-outline text-xs py-1.5 px-3 flex-1"><Edit3 size={13} /> Edit</button>
                    {u.role !== 'HR' && (
                      <button onClick={() => handleDelete(u)} className="btn-danger text-xs py-1.5 px-3"><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="font-display text-lg font-bold text-slate-900">{editUser ? 'Edit User' : 'Create New User'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={18} /></button>
            </div>

            {formError && (
              <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                <AlertCircle size={14} /> {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="John Doe" required />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5"><Mail size={13} className="inline mr-1 text-slate-400" />Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="john@company.com" required />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  <Lock size={13} className="inline mr-1 text-slate-400" />
                  Password {editUser && <span className="text-slate-400 font-normal">(leave blank to keep current)</span>}
                </label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field pr-10" placeholder={editUser ? '••••••••' : 'Min. 6 characters'} {...(!editUser && { required: true, minLength: 6 })} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Role</label>
                <div className="grid grid-cols-2 gap-2">
                  {roleOptions.map((r) => {
                    const RIcon = r.icon;
                    return (
                      <button key={r.value} type="button" onClick={() => setForm({ ...form, role: r.value })}
                        className={`p-2.5 rounded-xl border-2 flex items-center gap-2 transition-all text-sm ${
                          form.role === r.value ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'
                        }`}>
                        <RIcon size={15} style={{ color: r.color }} />
                        <span className={`font-medium ${form.role === r.value ? 'text-brand-700' : 'text-slate-600'}`}>{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5"><Building2 size={13} className="inline mr-1 text-slate-400" />Department</label>
                <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input-field" placeholder="e.g., Engineering" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reporting Manager</label>
                <select value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className="input-field">
                  <option value="">— No Manager —</option>
                  {hierarchyOptions.managers.map((m) => (
                    <option key={m._id} value={m._id}>{m.name} ({m.role})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Assigned Approver</label>
                <select value={form.assignedUserId} onChange={(e) => setForm({ ...form, assignedUserId: e.target.value })} className="input-field">
                  <option value="">— No Assigned User —</option>
                  {hierarchyOptions.assignedUsers.map((a) => (
                    <option key={a._id} value={a._id}>{a.name} ({a.role})</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-outline flex-1">Cancel</button>
                <button type="submit" disabled={formLoading} className="btn-primary flex-1">
                  {formLoading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {editUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

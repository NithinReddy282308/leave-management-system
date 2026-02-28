import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveAPI } from '../services/api';
import { CalendarPlus, CalendarDays, FileText, Send, Loader2, CheckCircle } from 'lucide-react';

const leaveTypes = [
  { value: 'SICK', label: 'Sick Leave', emoji: '🤒' },
  { value: 'CASUAL', label: 'Casual Leave', emoji: '☀️' },
  { value: 'ANNUAL', label: 'Annual Leave', emoji: '🏖️' },
  { value: 'MATERNITY', label: 'Maternity Leave', emoji: '👶' },
  { value: 'PATERNITY', label: 'Paternity Leave', emoji: '👨‍👦' },
  { value: 'UNPAID', label: 'Unpaid Leave', emoji: '📋' },
  { value: 'OTHER', label: 'Other', emoji: '📝' },
];

export default function ApplyLeave() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ leaveType: '', startDate: '', endDate: '', reason: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const totalDays = form.startDate && form.endDate
    ? Math.max(1, Math.ceil((new Date(form.endDate) - new Date(form.startDate)) / (1000 * 60 * 60 * 24)) + 1)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await leaveAPI.create(form);
      setSuccess(true);
      setTimeout(() => navigate('/my-leaves'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit leave request');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="animate-fade-in flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-emerald-500" />
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">Leave Request Submitted!</h2>
          <p className="text-slate-500">Your request is being reviewed. Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-3">
          <CalendarPlus size={24} className="text-brand-500" />
          Apply for Leave
        </h1>
        <p className="text-slate-500 text-sm mt-1">Fill in the details below to submit your leave request</p>
      </div>

      {error && (
        <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 lg:p-8 space-y-6">
        {/* Leave Type */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">Leave Type</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {leaveTypes.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setForm({ ...form, leaveType: type.value })}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  form.leaveType === type.value
                    ? 'border-brand-500 bg-brand-50 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <span className="text-lg block mb-1">{type.emoji}</span>
                <span className={`text-xs font-semibold ${form.leaveType === type.value ? 'text-brand-700' : 'text-slate-600'}`}>
                  {type.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Dates */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              <CalendarDays size={14} className="inline mr-1.5 text-slate-400" />
              Start Date
            </label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="input-field"
              min={new Date().toISOString().split('T')[0]}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              <CalendarDays size={14} className="inline mr-1.5 text-slate-400" />
              End Date
            </label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="input-field"
              min={form.startDate || new Date().toISOString().split('T')[0]}
              required
            />
          </div>
        </div>

        {totalDays > 0 && (
          <div className="p-3 rounded-lg bg-brand-50 border border-brand-200 text-brand-700 text-sm font-medium">
            📅 Total: {totalDays} day{totalDays !== 1 ? 's' : ''}
          </div>
        )}

        {/* Reason */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            <FileText size={14} className="inline mr-1.5 text-slate-400" />
            Reason
          </label>
          <textarea
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="input-field min-h-[120px] resize-y"
            placeholder="Briefly describe the reason for your leave..."
            maxLength={500}
            required
          />
          <p className="text-xs text-slate-400 mt-1 text-right">{form.reason.length}/500</p>
        </div>

        {/* Submit */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-outline flex-1 sm:flex-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !form.leaveType}
            className="btn-primary flex-1 sm:flex-none"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Submit Request
          </button>
        </div>
      </form>
    </div>
  );
}

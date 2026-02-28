import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { leaveAPI } from '../services/api';
import {
  ClipboardCheck, CheckCircle, XCircle, Loader2,
  CalendarDays, User, MessageSquare, ChevronDown, ChevronUp, Clock, Circle
} from 'lucide-react';

export default function Approvals() {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [comments, setComments] = useState({});
  const [feedback, setFeedback] = useState(null);

  useEffect(() => { fetchPending(); }, []);

  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await leaveAPI.getPending();
      setLeaves(res.data.leaves || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleAction = async (leaveId, action) => {
    setActionLoading(`${leaveId}-${action}`);
    try {
      const comment = comments[leaveId] || '';
      if (action === 'approve') await leaveAPI.approve(leaveId, { comment });
      else await leaveAPI.reject(leaveId, { comment });

      setFeedback({
        type: action === 'approve' ? 'success' : 'info',
        message: `Leave ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      });
      // Remove from list immediately
      setLeaves((prev) => prev.filter((l) => l._id !== leaveId));
      setExpandedId(null);
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || `Failed to ${action}` });
      setTimeout(() => setFeedback(null), 4000);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="animate-fade-in max-w-4xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-3">
          <ClipboardCheck size={24} className="text-brand-500" />
          Pending Approvals
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {leaves.length > 0
            ? `${leaves.length} request${leaves.length !== 1 ? 's' : ''} waiting for your decision`
            : 'Review and take action on leave requests'}
        </p>
      </div>

      {feedback && (
        <div className={`mb-4 p-3 rounded-lg text-sm font-medium animate-fade-in ${
          feedback.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' :
          feedback.type === 'error' ? 'bg-red-50 border border-red-200 text-red-700' :
          'bg-brand-50 border border-brand-200 text-brand-700'
        }`}>{feedback.message}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40"><Loader2 size={28} className="animate-spin text-brand-500" /></div>
      ) : leaves.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckCircle size={48} className="mx-auto mb-4 text-emerald-300" />
          <h3 className="font-display font-bold text-slate-700 mb-1">All caught up!</h3>
          <p className="text-slate-400 text-sm">No pending leave requests require your approval</p>
        </div>
      ) : (
        <div className="space-y-3">
          {leaves.map((leave) => {
            const currentChainStep = leave.approvalChain?.[leave.currentStep];

            return (
              <div key={leave._id} className="card overflow-hidden">
                {/* Header row */}
                <button onClick={() => setExpandedId(expandedId === leave._id ? null : leave._id)}
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50/50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center shrink-0">
                    <User size={18} className="text-brand-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-semibold text-slate-800 text-sm">{leave.userId?.name}</span>
                      <span className="badge-role">{leave.leaveType}</span>
                      <span className="badge-pending">
                        {currentChainStep?.stage || 'PENDING'} STAGE
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={12} />
                        {new Date(leave.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {' → '}
                        {new Date(leave.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span>{leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}</span>
                      {leave.userId?.department && <span>· {leave.userId.department}</span>}
                    </div>
                  </div>
                  {expandedId === leave._id
                    ? <ChevronUp size={18} className="text-slate-400 shrink-0" />
                    : <ChevronDown size={18} className="text-slate-400 shrink-0" />}
                </button>

                {/* Expanded details */}
                {expandedId === leave._id && (
                  <div className="px-4 pb-4 border-t border-slate-100 pt-3 space-y-4 animate-fade-in">
                    {/* Reason */}
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Reason</p>
                      <p className="text-sm text-slate-600">{leave.reason}</p>
                    </div>

                    {/* Employee info */}
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Employee</p>
                      <p className="text-sm text-slate-600">{leave.userId?.name} — {leave.userId?.email}</p>
                    </div>

                    {/* Approval Chain Progress */}
                    {leave.approvalChain && leave.approvalChain.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Approval Progress</p>
                        <div className="flex items-center gap-1 flex-wrap">
                          {leave.approvalChain.map((step, idx) => {
                            const isDone = step.decision !== null;
                            const isCurrent = idx === leave.currentStep && leave.status === 'PENDING';
                            const isApproved = step.decision === 'APPROVED';

                            return (
                              <div key={idx} className="flex items-center gap-1">
                                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                  isApproved ? 'bg-emerald-100 text-emerald-700' :
                                  isCurrent ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-300' :
                                  'bg-slate-100 text-slate-400'
                                }`}>
                                  {isApproved ? <CheckCircle size={12} /> :
                                   isCurrent ? <Clock size={12} /> :
                                   <Circle size={12} />}
                                  {step.stage}
                                </div>
                                {idx < leave.approvalChain.length - 1 && (
                                  <div className={`w-4 h-0.5 ${isApproved ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Show previous approvals */}
                        {leave.approvalChain.filter(s => s.decision === 'APPROVED').length > 0 && (
                          <div className="mt-3 space-y-1.5">
                            {leave.approvalChain.filter(s => s.decision === 'APPROVED').map((step, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-xs text-emerald-600">
                                <CheckCircle size={12} />
                                <span>{step.decidedBy?.name || 'Unknown'} ({step.stage}) approved</span>
                                {step.comment && <span className="text-slate-400">— "{step.comment}"</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Your action: Comment + Approve/Reject */}
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-2">
                        ⚡ Your Action Required
                      </p>
                      <div className="mb-3">
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                          <MessageSquare size={12} className="inline mr-1" />Comment (optional)
                        </label>
                        <textarea
                          value={comments[leave._id] || ''}
                          onChange={(e) => setComments({ ...comments, [leave._id]: e.target.value })}
                          className="input-field min-h-[60px] resize-y text-sm"
                          placeholder="Add a comment for the employee..."
                        />
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleAction(leave._id, 'approve')}
                          disabled={!!actionLoading}
                          className="btn-success"
                        >
                          {actionLoading === `${leave._id}-approve`
                            ? <Loader2 size={14} className="animate-spin" />
                            : <CheckCircle size={14} />}
                          Approve
                        </button>
                        <button
                          onClick={() => handleAction(leave._id, 'reject')}
                          disabled={!!actionLoading}
                          className="btn-danger"
                        >
                          {actionLoading === `${leave._id}-reject`
                            ? <Loader2 size={14} className="animate-spin" />
                            : <XCircle size={14} />}
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
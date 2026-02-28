import { useState, useEffect } from 'react';
import { leaveAPI } from '../services/api';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck, CalendarPlus, Filter, ChevronDown, ChevronUp,
  CalendarDays, Clock, CheckCircle, XCircle, Loader2, MessageSquare, Info, Circle
} from 'lucide-react';

export default function MyLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => { fetchLeaves(); }, [filter]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await leaveAPI.getMyLeaves({ status: filter || undefined });
      setLeaves(res.data.leaves || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  return (
    <div className="animate-fade-in max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-3">
            <ClipboardCheck size={24} className="text-brand-500" />
            My Leaves
          </h1>
          <p className="text-slate-500 text-sm mt-1">Track all your leave requests and their approval progress</p>
        </div>
        <Link to="/apply-leave" className="btn-primary"><CalendarPlus size={16} /> Apply Leave</Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
        <Filter size={14} className="text-slate-400 shrink-0" />
        {[
          { value: '', label: 'All' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
        ].map((f) => (
          <button key={f.value} onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              filter === f.value ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300'
            }`}>{f.label}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40"><Loader2 size={28} className="animate-spin text-brand-500" /></div>
      ) : leaves.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays size={48} className="mx-auto mb-4 text-slate-300" />
          <h3 className="font-display font-bold text-slate-700 mb-1">No leave requests found</h3>
          <p className="text-slate-400 text-sm mb-4">{filter ? 'Try changing the filter' : "You haven't applied for any leaves yet"}</p>
          <Link to="/apply-leave" className="btn-primary inline-flex"><CalendarPlus size={16} /> Apply Now</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {leaves.map((leave) => (
            <div key={leave._id} className="card overflow-hidden">
              <button onClick={() => setExpandedId(expandedId === leave._id ? null : leave._id)}
                className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="badge-role">{leave.leaveType}</span>
                    <span className={`badge-${leave.status.toLowerCase()}`}>{leave.status}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays size={13} className="text-slate-400" />
                      {new Date(leave.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' → '}
                      {new Date(leave.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="text-slate-400 text-xs">{leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}</span>
                  </div>
                </div>
                {expandedId === leave._id ? <ChevronUp size={18} className="text-slate-400 shrink-0" /> : <ChevronDown size={18} className="text-slate-400 shrink-0" />}
              </button>

              {expandedId === leave._id && (
                <div className="px-4 pb-4 border-t border-slate-100 pt-3 space-y-4 animate-fade-in">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Reason</p>
                    <p className="text-sm text-slate-600">{leave.reason}</p>
                  </div>

                  {/* Approval Pipeline Visual */}
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Approval Pipeline</p>
                    <div className="space-y-0">
                      {(leave.approvalChain || []).map((step, idx) => {
                        const isCurrentStep = leave.status === 'PENDING' && idx === leave.currentStep;
                        const isDone = step.decision !== null;
                        const isApproved = step.decision === 'APPROVED';
                        const isRejected = step.decision === 'REJECTED';
                        const isFuture = !isDone && !isCurrentStep;

                        return (
                          <div key={idx} className="flex items-start gap-3">
                            {/* Vertical line + icon */}
                            <div className="flex flex-col items-center">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                isApproved ? 'bg-emerald-100' :
                                isRejected ? 'bg-red-100' :
                                isCurrentStep ? 'bg-amber-100 ring-2 ring-amber-300' :
                                'bg-slate-100'
                              }`}>
                                {isApproved ? <CheckCircle size={14} className="text-emerald-600" /> :
                                 isRejected ? <XCircle size={14} className="text-red-600" /> :
                                 isCurrentStep ? <Clock size={14} className="text-amber-600" /> :
                                 <Circle size={14} className="text-slate-300" />}
                              </div>
                              {idx < leave.approvalChain.length - 1 && (
                                <div className={`w-0.5 h-8 ${isDone ? 'bg-emerald-200' : 'bg-slate-200'}`} />
                              )}
                            </div>

                            {/* Content */}
                            <div className="pb-4 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={`text-sm font-semibold ${
                                  isCurrentStep ? 'text-amber-700' : isDone ? 'text-slate-700' : 'text-slate-400'
                                }`}>{step.stage}</span>
                                {isApproved && <span className="text-[11px] font-bold text-emerald-600">APPROVED</span>}
                                {isRejected && <span className="text-[11px] font-bold text-red-600">REJECTED</span>}
                                {isCurrentStep && <span className="text-[11px] font-bold text-amber-600">WAITING</span>}
                                {isFuture && <span className="text-[11px] text-slate-400">UPCOMING</span>}
                              </div>
                              {step.decidedBy && (
                                <p className="text-xs text-slate-500 mt-0.5">
                                  by {step.decidedBy?.name || 'Unknown'} — {new Date(step.decidedAt).toLocaleString()}
                                </p>
                              )}
                              {isCurrentStep && step.approverId && (
                                <p className="text-xs text-amber-600 mt-0.5">
                                  Assigned to: {step.approverId?.name || 'Unknown'}
                                </p>
                              )}
                              {isCurrentStep && !step.approverId && step.stage === 'HR' && (
                                <p className="text-xs text-amber-600 mt-0.5">Waiting for any HR to approve</p>
                              )}
                              {step.comment && (
                                <p className="text-xs text-slate-500 mt-1 flex items-start gap-1">
                                  <MessageSquare size={11} className="mt-0.5 shrink-0" />{step.comment}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { LogIn, Eye, EyeOff, Mail, Lock, CalendarPlus, ArrowRight, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const userData = await login(email, password);
      if (userData) {
        navigate('/dashboard', { replace: true });
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setForgotMsg('');
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword({ email });
      setForgotMsg(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 relative overflow-hidden items-center justify-center p-12">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-20 left-20 w-72 h-72 bg-brand-600/20 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 rounded-2xl bg-brand-500 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <CalendarPlus size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-white font-display text-3xl font-bold">LeaveFlow</h1>
              <p className="text-slate-400 text-sm font-medium">Management System</p>
            </div>
          </div>

          <h2 className="text-white font-display text-4xl font-bold leading-tight mb-6">
            Streamline your<br />
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #60a5fa, #a78bfa, #34d399)' }}>
              leave management
            </span>
          </h2>

          <p className="text-slate-400 text-lg leading-relaxed mb-10">
            A complete hierarchical approval workflow. From request to approval, everything flows seamlessly.
          </p>

          <div className="space-y-4">
            {[
              { step: '01', text: 'Employee submits leave request' },
              { step: '02', text: 'Manager reviews and approves' },
              { step: '03', text: 'HR gives final authorization' },
            ].map((item) => (
              <div key={item.step} className="flex items-center gap-4 group">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-brand-400 font-mono text-sm font-bold group-hover:bg-brand-600/20 transition-colors">
                  {item.step}
                </div>
                <span className="text-slate-300 text-sm">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-slate-50">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center">
              <CalendarPlus size={20} className="text-white" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">LeaveFlow</h1>
          </div>

          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
              {forgotMode ? 'Reset Password' : 'Welcome back'}
            </h2>
            <p className="text-slate-500 text-sm">
              {forgotMode ? 'Enter your email to receive a temporary password' : 'Sign in to your account to continue'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}
          {forgotMsg && (
            <div className="mb-6 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 text-sm">
              {forgotMsg}
            </div>
          )}

          <form onSubmit={forgotMode ? handleForgot : handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-10"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            {!forgotMode && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-10 pr-10"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : forgotMode ? (
                <>Send Reset Email</>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => { setForgotMode(!forgotMode); setError(''); setForgotMsg(''); }}
              className="text-sm text-brand-600 hover:text-brand-700 font-medium"
            >
              {forgotMode ? '← Back to Sign In' : 'Forgot your password?'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

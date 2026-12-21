import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Building2, Shield, User, Store, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

const DEMO_ACCOUNTS = [
  { role: 'Citizen', email: 'citizen@civicconnect.gov', pass: 'Citizen@123', icon: User },
  { role: 'Administrator', email: 'admin@civicconnect.gov', pass: 'Admin@123', icon: Shield },
  { role: 'Business Owner', email: 'owner@civicconnect.gov', pass: 'Business@123', icon: Store },
];

export default function LoginPage() {
  const { login, getHomePathForRole } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      toast.success(`Welcome back, ${user.full_name}!`);
      const redirectTo = location.state?.from?.pathname || getHomePathForRole(user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acct) => {
    setEmail(acct.email);
    setPassword(acct.pass);
    setError('');
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col items-center justify-center px-4 py-12 sm:px-6 lg:flex-row lg:items-stretch lg:gap-8 lg:py-16">
      <div className="w-full max-w-md card p-7 sm:p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#142B4A]">
            <Building2 className="h-5 w-5 text-[#14B8A6]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#142B4A]">Sign In to CivicConnect</h1>
            <p className="text-xs text-slate-500">Access your citizen, business, or admin portal</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              className="input"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Local Demo Credentials Card */}
      <div className="mt-6 w-full max-w-md rounded-2xl bg-[#142B4A] p-7 text-white shadow-card lg:mt-0 lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="inline-block rounded-full bg-teal-500/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
            Local Dev Test Accounts
          </span>
          <h2 className="mt-3 text-xl font-bold">Quick Role Access</h2>
          <p className="mt-2 text-sm text-slate-300">
            Select a seeded demonstration account below to explore each role-based workspace immediately.
          </p>

          <div className="mt-6 space-y-3">
            {DEMO_ACCOUNTS.map((acct) => {
              const Icon = acct.icon;
              return (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => fillDemo(acct)}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3.5 text-left transition hover:border-[#14B8A6] hover:bg-white/10"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#14B8A6]/20 text-[#14B8A6]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white">{acct.role}</p>
                    <p className="truncate text-xs text-slate-300">{acct.email}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-teal-300">Use →</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-6 text-xs text-slate-400">
          Secured with bcrypt password hashing, signed JWT tokens, and server-side RBAC enforcement.
        </p>
      </div>
    </div>
  );
}

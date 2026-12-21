import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, User, Store, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const { register, getHomePathForRole } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'citizen',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters long.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: form.role,
      });
      toast.success('Account created successfully! Welcome to CivicConnect.');
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to complete registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="card p-7 sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-[#142B4A]">Create Your CivicConnect Account</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Join as a citizen to report municipal issues or as a small business owner to list your services.
          </p>
        </div>

        {/* Role Selector */}
        <div className="mb-6 grid grid-cols-2 gap-3">
          {[
            { id: 'citizen', label: 'Citizen', desc: 'Report & track city issues', icon: User },
            { id: 'business_owner', label: 'Business Owner', desc: 'Manage shop & listings', icon: Store },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = form.role === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChange('role', opt.id)}
                className={`flex flex-col items-center rounded-xl border-2 p-3.5 text-center transition ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/70 text-[#142B4A]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                <span className="mt-1.5 text-sm font-bold">{opt.label}</span>
                <span className="text-[11px] text-slate-500">{opt.desc}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              required
              className="input"
              placeholder="e.g. Jordan Taylor"
              value={form.full_name}
              onChange={(e) => handleChange('full_name', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                type="email"
                required
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="reg-phone">Phone Number (Optional)</label>
              <input
                id="reg-phone"
                type="tel"
                className="input"
                placeholder="512-555-0199"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                required
                className="input"
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="reg-confirm">Confirm Password</label>
              <input
                id="reg-confirm"
                type="password"
                required
                className="input"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  BarChart3,
  Store,
  ShieldCheck,
  Clock,
  Camera,
  Building2,
  Star,
} from 'lucide-react';
import { authApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const FEATURES = [
  {
    icon: Camera,
    title: 'Instant Issue Reporting',
    desc: 'Log potholes, leaks, waste, and streetlight failures with photo evidence and precise GPS coordinates.',
    color: 'bg-blue-50 text-[#2563EB]',
  },
  {
    icon: Clock,
    title: 'Transparent SLA Tracking',
    desc: 'Every report generates a unique tracking ID with real-time workflow status updates and audit history.',
    color: 'bg-teal-50 text-[#0D9488]',
  },
  {
    icon: BarChart3,
    title: 'Municipal Data Analytics',
    desc: 'Department scorecards, category breakdowns, trend charts, geospatial heat pins, and one-click CSV exports.',
    color: 'bg-navy-50 text-[#142B4A]',
  },
  {
    icon: Store,
    title: 'Local Business Directory',
    desc: 'Empowering small-scale businesses to manage profiles, showcase products/services, and grow neighborhood reach.',
    color: 'bg-amber-50 text-amber-600',
  },
];

const CATEGORIES = [
  'Road & Pothole Issues',
  'Garbage & Waste Management',
  'Water Supply Problems',
  'Drainage & Sewage',
  'Streetlight Failures',
  'Public Sanitation',
  'Other Municipal Issues',
];

export default function LandingPage() {
  const { isAuthenticated, user, getHomePathForRole } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    authApi
      .publicStats()
      .then((res) => setStats(res.data.data))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F2138] via-[#142B4A] to-[#1D3D66] text-white">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #14B8A6 0, transparent 40%), radial-gradient(circle at 80% 70%, #2563EB 0, transparent 45%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:flex lg:items-center lg:justify-between lg:gap-12 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Data-Driven Municipal Platform · 2026
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
              Smart Civic Governance Meets <span className="text-[#14B8A6]">Local Commerce</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              CivicConnect unifies citizens, municipal administrators, and small-scale business owners in one transparent platform—streamlining issue resolution while championing neighborhood enterprises.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <Link to={getHomePathForRole(user?.role)} className="btn-teal px-6 py-3 text-sm">
                  Go to Your Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-teal px-6 py-3 text-sm">
                    Report a Civic Issue <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Sign In to Portal
                  </Link>
                </>
              )}
              <Link
                to="/businesses"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:text-white"
              >
                <Store className="h-4 w-4 text-[#14B8A6]" /> Explore Local Businesses
              </Link>
            </div>
          </div>

          {/* Live Metric Snapshot Panel */}
          <div className="mt-12 w-full max-w-md lg:mt-0">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#14B8A6]" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                    Live City Pulse
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Live DB
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-medium text-slate-300">Reports Logged</p>
                  <p className="tabular-nums mt-1 text-3xl font-extrabold text-white">
                    {stats ? stats.totalComplaints : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-medium text-slate-300">Resolution Rate</p>
                  <p className="tabular-nums mt-1 text-3xl font-extrabold text-[#14B8A6]">
                    {stats ? `${stats.resolutionRate}%` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-medium text-slate-300">Local Businesses</p>
                  <p className="tabular-nums mt-1 text-3xl font-extrabold text-white">
                    {stats ? stats.activeBusinesses : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-medium text-slate-300">Citizen Rating</p>
                  <p className="tabular-nums mt-1 flex items-center gap-1 text-3xl font-extrabold text-amber-300">
                    {stats ? stats.satisfactionRating : '—'}
                    <Star className="h-5 w-5 fill-amber-300 text-amber-300" />
                  </p>
                </div>
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-[#14B8A6]" />
                {stats ? `${stats.departments} municipal departments actively connected` : 'Connecting to municipal database...'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-[#142B4A]">
            One Platform. Three Connected Communities.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Built with role-based security, normalized relational data architecture, geolocation mapping, and real-time analytics.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card-hover p-6">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${feat.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#142B4A]">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Issue Categories & How It Works */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Citizen Reporting Workflow
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#142B4A]">
              From Submission to Verified Resolution
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Every civic issue follows an auditable 6-stage lifecycle so citizens always know which department owns their request and when SLA targets apply.
            </p>
            <ol className="mt-6 space-y-4">
              {[
                ['1. Report & Pin Location', 'Describe the issue, attach photos, and capture GPS coordinates automatically or on the map.'],
                ['2. Intake & Assignment', 'Municipal admins verify priority, detect duplicates, and assign the ticket to the right department.'],
                ['3. Field Execution & Audit', 'Crews update progress in real time with remarks recorded permanently in the status history.'],
                ['4. Verify & Share Feedback', 'Once resolved, citizens rate the service quality and close the feedback loop.'],
              ].map(([title, desc]) => (
                <li key={title} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#14B8A6]" />
                  <div>
                    <p className="text-sm font-bold text-[#142B4A]">{title}</p>
                    <p className="text-sm text-slate-600">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="card bg-slate-50/70 p-7">
            <div className="flex items-center gap-2 text-[#142B4A]">
              <MapPin className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-lg font-bold">Supported Municipal Categories</h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Specialized SLA windows automatically apply based on issue category and urgency level.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {CATEGORIES.map((cat) => (
                <span
                  key={cat}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm"
                >
                  {cat}
                </span>
              ))}
            </div>
            <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/80 p-4">
              <p className="text-sm font-semibold text-[#142B4A]">Own a Local Small Business?</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Register your storefront, publish products and services, track citizen profile views, and appear on the public directory map.
              </p>
              <Link to="/register" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline">
                Create a Business Owner Account <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

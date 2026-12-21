import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Download,
  Users,
  Store,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { adminApi, extractErrorMessage } from '../../services/api';
import {
  KpiCard,
  PageHeader,
  StatusBadge,
  PriorityBadge,
  LoadingSpinner,
  formatDate,
} from '../../components/UI';
import { IssueMap } from '../../components/MapComponents';
import { useToast } from '../../context/ToastContext';

const CHART_COLORS = ['#142B4A', '#2563EB', '#14B8A6', '#F59E0B', '#6366F1', '#EC4899', '#64748B'];

export default function AdminDashboardPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.dashboard();
      setData(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load admin dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    try {
      const res = await adminApi.exportCsv();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `civicconnect-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading || !data) return <LoadingSpinner label="Calculating live database analytics..." />;

  const { kpis, charts, mapPoints, recentComplaints } = data;

  return (
    <div>
      <PageHeader
        title="Municipal Admin Dashboard"
        subtitle="Real-time operational metrics calculated directly from the CivicConnect database."
        actions={
          <>
            <button onClick={load} className="btn-secondary py-2">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button onClick={handleExport} className="btn-navy py-2">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </>
        }
      />

      {/* 6 Required KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard title="Total Complaints" value={kpis.totalComplaints} icon={ClipboardList} tone="navy" subtitle={`${kpis.totalCitizens} citizens`} />
        <KpiCard title="Pending" value={kpis.pendingComplaints} icon={Clock} tone="amber" subtitle="Needs action / assigned" />
        <KpiCard title="In Progress" value={kpis.inProgressComplaints} icon={RefreshCw} tone="blue" subtitle="Active field work" />
        <KpiCard title="Resolved" value={kpis.resolvedComplaints} icon={CheckCircle2} tone="emerald" subtitle="Resolved & closed" />
        <KpiCard title="Resolution Rate" value={`${kpis.resolutionRate}%`} icon={TrendingUp} tone="teal" subtitle={`Avg ${kpis.avgResolutionHours}h to resolve`} />
        <KpiCard title="SLA Compliance" value={`${kpis.slaComplianceRate}%`} icon={ShieldCheck} tone={kpis.slaComplianceRate >= 75 ? 'teal' : 'rose'} subtitle={`${kpis.overdueOpen} currently overdue`} />
      </div>

      {/* Primary Charts Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#142B4A]">Monthly Complaint Trends</h2>
              <p className="text-xs text-slate-500">Submitted vs. resolved reports over time</p>
            </div>
            <Link to="/admin/analytics" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Full Analytics →
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#14B8A6" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-[#142B4A]">Distribution by Category</h2>
          <p className="mb-3 text-xs text-slate-500">Share of total reported municipal issues</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.byCategory}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {charts.byCategory.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Performance & Map */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-6">
          <h2 className="text-base font-bold text-[#142B4A]">Resolved vs Pending by Department</h2>
          <p className="mb-4 text-xs text-slate-500">Workload and completion balance across teams</p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.byDepartment} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={135}
                  tick={{ fontSize: 10.5, fill: '#334155' }}
                />
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#14B8A6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" name="Open / Pending" stackId="a" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#142B4A]">Geospatial Issue Map</h2>
              <p className="text-xs text-slate-500">{mapPoints.length} geotagged complaints</p>
            </div>
            <Link to="/admin/complaints" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Manage All →
            </Link>
          </div>
          <IssueMap
            points={mapPoints}
            height="300px"
            onMarkerClick={(p) => navigate(`/admin/complaints/${p.complaint_id}`)}
          />
        </div>
      </div>

      {/* Recent Complaints + Quick Platform Summary */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card overflow-hidden lg:col-span-9">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-[#142B4A]">Latest Submitted Reports</h2>
            <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
              Open Queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Report</th>
                  <th className="px-4 py-3">Citizen</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentComplaints.map((c) => (
                  <tr
                    key={c.complaint_id}
                    onClick={() => navigate(`/admin/complaints/${c.complaint_id}`)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">{c.tracking_id}</span>
                      <p className="max-w-xs truncate font-semibold text-slate-900">{c.title}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{c.citizen_name}</td>
                    <td className="px-4 py-3.5"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(c.submitted_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <div className="card p-5">
            <div className="flex items-center gap-2 text-[#142B4A]">
              <Users className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-sm font-bold">Community</h3>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{kpis.totalUsers}</p>
            <p className="text-xs text-slate-500">Registered accounts</p>
            <Link to="/admin/users" className="mt-3 inline-block text-xs font-semibold text-[#2563EB] hover:underline">
              Manage Users →
            </Link>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 text-[#142B4A]">
              <Store className="h-5 w-5 text-[#14B8A6]" />
              <h3 className="text-sm font-bold">Local Commerce</h3>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{kpis.activeBusinesses}</p>
            <p className="text-xs text-slate-500">Active of {kpis.totalBusinesses} businesses</p>
            <Link to="/admin/users" className="mt-3 inline-block text-xs font-semibold text-[#2563EB] hover:underline">
              Manage Listings →
            </Link>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Citizen Satisfaction</p>
            <p className="tabular-nums mt-1 text-2xl font-bold text-amber-500">
              {kpis.avgFeedbackRating || '—'} / 5
            </p>
            <p className="text-xs text-slate-500">From {kpis.feedbackCount} verified ratings</p>
          </div>
        </div>
      </div>
    </div>
  );
}

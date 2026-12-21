import { useEffect, useState, useCallback } from 'react';
import { Download, Filter, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { adminApi, metaApi, extractErrorMessage } from '../../services/api';
import { PageHeader, KpiCard, LoadingSpinner } from '../../components/UI';
import { useToast } from '../../context/ToastContext';

const COLORS = ['#142B4A', '#2563EB', '#14B8A6', '#F59E0B', '#6366F1', '#EC4899', '#64748B'];
const PRIORITY_COLORS = ['#E11D48', '#EA580C', '#2563EB', '#14B8A6'];
const SLA_COLORS = ['#10B981', '#E11D48', '#3B82F6'];

export default function AnalyticsReportsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    category_id: 'all',
    department_id: 'all',
  });

  useEffect(() => {
    Promise.all([metaApi.categories(), metaApi.departments()])
      .then(([cRes, dRes]) => {
        setCategories(cRes.data.data || []);
        setDepartments(dRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.analytics({
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
        category_id: filters.category_id !== 'all' ? filters.category_id : undefined,
        department_id: filters.department_id !== 'all' ? filters.department_id : undefined,
      });
      setData(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    try {
      const res = await adminApi.exportCsv({
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
        category_id: filters.category_id !== 'all' ? filters.category_id : undefined,
        department_id: filters.department_id !== 'all' ? filters.department_id : undefined,
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `civicconnect-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Filtered CSV report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Analytics & Reports"
        subtitle="Slice complaint trends, SLA compliance, and department performance with live CSV export."
        actions={
          <>
            <button onClick={load} className="btn-secondary">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button onClick={handleExport} className="btn-primary">
              <Download className="h-4 w-4" /> Download CSV Report
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="card mb-6 grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <label className="label">From Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_from}
            onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
          />
        </div>
        <div className="md:col-span-3">
          <label className="label">To Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_to}
            onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
          />
        </div>
        <div className="md:col-span-3">
          <label className="label">Category</label>
          <select
            className="input"
            value={filters.category_id}
            onChange={(e) => setFilters((f) => ({ ...f, category_id: e.target.value }))}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <label className="label">Department</label>
          <select
            className="input"
            value={filters.department_id}
            onChange={(e) => setFilters((f) => ({ ...f, department_id: e.target.value }))}
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between md:col-span-12">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Showing {data?.kpis.totalComplaints ?? 0} matching complaints
          </span>
          <button
            onClick={() => setFilters({ date_from: '', date_to: '', category_id: 'all', department_id: 'all' })}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Matching Reports" value={data.kpis.totalComplaints} tone="navy" subtitle={`${data.kpis.rejectedComplaints} rejected`} />
            <KpiCard title="Resolution Rate" value={`${data.kpis.resolutionRate}%`} tone="teal" subtitle={`${data.kpis.resolvedComplaints} resolved`} />
            <KpiCard title="SLA Compliance" value={`${data.kpis.slaComplianceRate}%`} tone="blue" subtitle={`${data.kpis.slaMet} met · ${data.kpis.slaBreached} breached`} />
            <KpiCard title="Avg. Resolution Time" value={`${data.kpis.avgResolutionHours}h`} tone="amber" subtitle={`Rating: ${data.kpis.avgFeedbackRating || '—'} / 5`} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-3 text-base font-bold text-[#142B4A]">Monthly Volume &amp; Resolution</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip contentStyle={{ borderRadius: '12px' }} />
                    <Legend />
                    <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#2563EB" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#14B8A6" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="pending" name="Pending" stroke="#F59E0B" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-3 text-base font-bold text-[#142B4A]">Resolved vs Pending by Category</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: '#64748B' }} interval={0} angle={-15} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip contentStyle={{ borderRadius: '12px' }} />
                    <Legend />
                    <Bar dataKey="resolved" name="Resolved" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-3 text-base font-bold text-[#142B4A]">Complaint Priority Distribution</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.byPriority} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={90} label>
                      {data.charts.byPriority.map((entry, idx) => (
                        <Cell key={entry.name} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-3 text-base font-bold text-[#142B4A]">SLA Compliance Breakdown</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.slaBreakdown} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={52} outerRadius={88} paddingAngle={3}>
                      {data.charts.slaBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={SLA_COLORS[idx % SLA_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Department Scorecard Table */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#142B4A]">Department Performance Scorecard</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-4 py-3">Assigned</th>
                    <th className="px-4 py-3">Resolved</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Resolution Rate</th>
                    <th className="px-4 py-3">SLA Compliance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.charts.byDepartment.map((d) => (
                    <tr key={d.name} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-semibold text-[#142B4A]">{d.name}</td>
                      <td className="tabular-nums px-4 py-3">{d.total}</td>
                      <td className="tabular-nums px-4 py-3 text-teal-700 font-semibold">{d.resolved}</td>
                      <td className="tabular-nums px-4 py-3 text-amber-600 font-semibold">{d.pending}</td>
                      <td className="tabular-nums px-4 py-3">{d.resolutionRate}%</td>
                      <td className="tabular-nums px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.slaRate >= 75 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {d.slaRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

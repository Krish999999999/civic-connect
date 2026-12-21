import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  ClipboardList,
  CheckCircle2,
  Clock,
  Store,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { complaintApi, extractErrorMessage } from '../../services/api';
import {
  KpiCard,
  PageHeader,
  StatusBadge,
  PriorityBadge,
  LoadingSpinner,
  EmptyState,
  formatDate,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await complaintApi.list({ scope: 'mine', limit: 50 });
      setComplaints(res.data.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load your complaints.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 45000);
    return () => clearInterval(timer);
  }, [loadData]);

  const total = complaints.length;
  const resolved = complaints.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const pending = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Assigned'].includes(c.status)
  ).length;

  return (
    <div>
      <PageHeader
        title={`Hello, ${user?.full_name?.split(' ')[0] || 'Citizen'}`}
        subtitle="Track your submitted municipal reports, inspect status updates, and explore local businesses."
        actions={
          <>
            <button onClick={loadData} className="btn-secondary py-2">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <Link to="/citizen/submit" className="btn-primary py-2">
              <FilePlus2 className="h-4 w-4" /> Report New Issue
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Total Reported" value={total} icon={ClipboardList} tone="navy" subtitle="All complaints submitted" />
        <KpiCard title="Pending Review" value={pending} icon={Clock} tone="amber" subtitle="Submitted / assigned" />
        <KpiCard title="In Progress" value={inProgress} icon={RefreshCw} tone="blue" subtitle="Field crew active" />
        <KpiCard title="Resolved" value={resolved} icon={CheckCircle2} tone="teal" subtitle="Completed & closed" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#142B4A]">Recent Complaints</h2>
              <Link to="/citizen/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <LoadingSpinner />
            ) : complaints.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ClipboardList}
                  title="No complaints submitted yet"
                  description="Spot a pothole, broken streetlight, or water leak? Report it with GPS coordinates and track progress live."
                  action={
                    <Link to="/citizen/submit" className="btn-primary">
                      <FilePlus2 className="h-4 w-4" /> Submit First Report
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {complaints.slice(0, 6).map((c) => (
                  <Link
                    key={c.complaint_id}
                    to={`/complaints/${c.complaint_id}`}
                    className="flex flex-col gap-2 px-5 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">{c.tracking_id}</span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">{c.category_name}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">{c.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{c.address} · {formatDate(c.submitted_at)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card bg-gradient-to-br from-[#142B4A] to-[#1D3D66] p-6 text-white">
            <Store className="h-8 w-8 text-[#14B8A6]" />
            <h3 className="mt-3 text-lg font-bold">Support Local Businesses</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Browse verified neighborhood cafes, markets, pharmacies, and repair shops registered on CivicConnect.
            </p>
            <Link to="/businesses" className="btn-teal mt-5 w-full">
              Explore Directory <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-bold text-[#142B4A]">Quick Tips</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>• Enable GPS or click the map when reporting so crews locate issues faster.</li>
              <li>• Upload clear photos (JPEG, PNG, or WEBP up to 5MB each, max 5 files).</li>
              <li>• Once your report is Resolved, leave a star rating to help improve city service.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

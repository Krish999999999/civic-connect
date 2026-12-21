import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Download, ArrowRight } from 'lucide-react';
import { adminApi, complaintApi, metaApi, extractErrorMessage } from '../../services/api';
import {
  PageHeader,
  StatusBadge,
  PriorityBadge,
  SlaBadge,
  LoadingSpinner,
  EmptyState,
  Pagination,
  formatDate,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['all', 'Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const PRIORITIES = ['all', 'Critical', 'High', 'Medium', 'Low'];

export default function AdminComplaintsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    category_id: 'all',
    priority: 'all',
    department_id: 'all',
    sort: 'newest',
    page: 1,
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
      const res = await complaintApi.list({
        search: filters.search || undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
        category_id: filters.category_id !== 'all' ? filters.category_id : undefined,
        priority: filters.priority !== 'all' ? filters.priority : undefined,
        department_id: filters.department_id !== 'all' ? filters.department_id : undefined,
        sort: filters.sort,
        page: filters.page,
        limit: 12,
      });
      setItems(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (k, v) => setFilters((prev) => ({ ...prev, [k]: v, page: 1 }));

  const handleExport = async () => {
    try {
      const res = await adminApi.exportCsv({
        category_id: filters.category_id !== 'all' ? filters.category_id : undefined,
        department_id: filters.department_id !== 'all' ? filters.department_id : undefined,
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `civicconnect-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Complaint Management"
        subtitle="Filter, prioritize, assign municipal departments, and track SLA compliance."
        actions={
          <button onClick={handleExport} className="btn-navy">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        }
      />

      <div className="card mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search tracking ID, title, citizen, address..."
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select className="input" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p === 'all' ? 'All Priorities' : p}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select className="input" value={filters.category_id} onChange={(e) => setFilter('category_id', e.target.value)}>
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select className="input" value={filters.department_id} onChange={(e) => setFilter('department_id', e.target.value)}>
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <span className="flex items-center gap-1.5 text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" /> {pagination.total} complaints match filters
          </span>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Sort:</span>
            <select
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
              value={filters.sort}
              onChange={(e) => setFilter('sort', e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="priority">Priority (Critical first)</option>
              <option value="sla">SLA Deadline (Soonest)</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : !items.length ? (
        <EmptyState
          title="No complaints found"
          description="Try clearing or adjusting your active search filters."
          action={
            <button
              onClick={() =>
                setFilters({ search: '', status: 'all', category_id: 'all', priority: 'all', department_id: 'all', sort: 'newest', page: 1 })
              }
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Report</th>
                    <th className="px-4 py-3.5">Citizen</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status / SLA</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((c) => (
                    <tr key={c.complaint_id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">{c.tracking_id}</span>
                        <p className="mt-0.5 max-w-[230px] truncate font-semibold text-slate-900">{c.title}</p>
                        <p className="max-w-[230px] truncate text-xs text-slate-500">{c.category_name}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{c.citizen_name}</td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {c.assignment?.department_name || (
                          <span className="text-amber-600">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={c.status} />
                          <SlaBadge slaStatus={c.sla_status} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(c.submitted_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/admin/complaints/${c.complaint_id}`}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Manage <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </>
      )}
    </div>
  );
}

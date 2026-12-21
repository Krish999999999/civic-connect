import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, FilePlus2, ClipboardList, Trash2, Eye } from 'lucide-react';
import { complaintApi, metaApi, extractErrorMessage } from '../../services/api';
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

export default function MyComplaintsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    category_id: 'all',
    sort: 'newest',
    page: 1,
  });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  useEffect(() => {
    metaApi.categories().then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await complaintApi.list({
        scope: 'mine',
        search: filters.search || undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
        category_id: filters.category_id !== 'all' ? filters.category_id : undefined,
        sort: filters.sort,
        page: filters.page,
        limit: 10,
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

  const handleDelete = async (id) => {
    if (!window.confirm('Withdraw this complaint report?')) return;
    try {
      await complaintApi.remove(id);
      toast.success('Complaint withdrawn.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const setFilter = (k, v) => setFilters((prev) => ({ ...prev, [k]: v, page: 1 }));

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle="Track status history, inspect assigned departments, and submit feedback on resolved reports."
        actions={
          <Link to="/citizen/submit" className="btn-primary">
            <FilePlus2 className="h-4 w-4" /> New Complaint
          </Link>
        }
      />

      <div className="card mb-5 grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search by tracking ID, title, or address..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        <div className="md:col-span-3">
          <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</option>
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
          <select className="input" value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Highest Priority</option>
            <option value="sla">SLA Deadline</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No complaints match your view"
          description="Submit a new municipal complaint or reset the active filters."
          action={
            <Link to="/citizen/submit" className="btn-primary">
              <FilePlus2 className="h-4 w-4" /> Report Issue
            </Link>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Tracking ID / Title</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((c) => (
                    <tr key={c.complaint_id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">{c.tracking_id}</span>
                        <p className="mt-0.5 max-w-xs truncate font-semibold text-slate-900">{c.title}</p>
                        <p className="max-w-xs truncate text-xs text-slate-500">{c.address}</p>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">{c.category_name}</td>
                      <td className="px-4 py-4"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={c.status} />
                          <SlaBadge slaStatus={c.sla_status} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {formatDate(c.submitted_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/complaints/${c.complaint_id}`}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" /> Track
                          </Link>
                          {['Submitted', 'Under Review'].includes(c.status) && (
                            <button
                              onClick={() => handleDelete(c.complaint_id)}
                              className="rounded-xl border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              title="Withdraw complaint"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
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

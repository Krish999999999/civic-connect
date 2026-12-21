import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Store, Search, ExternalLink } from 'lucide-react';
import { adminApi, businessApi, extractErrorMessage } from '../../services/api';
import {
  PageHeader,
  LoadingSpinner,
  BusinessStatusBadge,
  formatDate,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';

export default function UsersManagementPage() {
  const toast = useToast();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, bRes] = await Promise.all([
        adminApi.users({ role: roleFilter !== 'all' ? roleFilter : undefined, search: search || undefined }),
        businessApi.list({ includeAll: 'true', limit: 100, search: search || undefined }),
      ]);
      setUsers(uRes.data.data || []);
      setBusinesses(bRes.data.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleUserActive = async (u) => {
    try {
      await adminApi.updateUser(u.user_id, { is_active: !u.is_active });
      toast.success(`${u.full_name} ${u.is_active ? 'suspended' : 'reactivated'}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const changeBusinessStatus = async (biz, status) => {
    try {
      await adminApi.updateBusinessStatus(biz.business_id, status);
      toast.success(`${biz.business_name} set to ${status}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Users & Business Registrations"
        subtitle="Manage citizen accounts, municipal staff, and public small business listings."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'users' ? 'bg-[#142B4A] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" /> Users ({users.length})
          </button>
          <button
            onClick={() => setTab('businesses')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'businesses' ? 'bg-[#142B4A] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="h-4 w-4" /> Businesses ({businesses.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 py-2 text-xs w-60"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {tab === 'users' && (
            <select
              className="input py-2 text-xs w-40"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="citizen">Citizens</option>
              <option value="business_owner">Business Owners</option>
              <option value="admin">Administrators</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'users' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Activity</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.user_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{u.full_name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {u.role === 'business_owner'
                        ? `${u.business_count} business`
                        : `${u.complaint_count} reports`}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        {u.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Business</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Listings / Views</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Moderate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {businesses.map((b) => (
                  <tr key={b.business_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link to={`/businesses/${b.business_id}`} className="inline-flex items-center gap-1 font-semibold text-[#142B4A] hover:text-[#2563EB]">
                        {b.business_name} <ExternalLink className="h-3 w-3" />
                      </Link>
                      <p className="max-w-xs truncate text-xs text-slate-500">{b.address}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{b.owner_name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{b.category}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {b.product_count} items · {b.views_count} views
                    </td>
                    <td className="px-4 py-3.5"><BusinessStatusBadge status={b.status} /></td>
                    <td className="px-4 py-3.5 text-right">
                      <select
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                        value={b.status}
                        onChange={(e) => changeBusinessStatus(b, e.target.value)}
                      >
                        <option value="Active">Active</option>
                        <option value="Pending">Pending</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

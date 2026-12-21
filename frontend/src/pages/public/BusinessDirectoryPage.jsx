import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Phone, Store, Package, Eye, Map, LayoutGrid } from 'lucide-react';
import { businessApi, metaApi, extractErrorMessage } from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader, Pagination } from '../../components/UI';
import { IssueMap } from '../../components/MapComponents';
import { useToast } from '../../context/ToastContext';

export default function BusinessDirectoryPage() {
  const toast = useToast();
  const [businesses, setBusinesses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [filters, setFilters] = useState({ search: '', category: 'all', location: '', page: 1 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  useEffect(() => {
    metaApi
      .businessCategories()
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});
  }, []);

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await businessApi.list({
        search: filters.search || undefined,
        category: filters.category !== 'all' ? filters.category : undefined,
        location: filters.location || undefined,
        page: filters.page,
        limit: viewMode === 'map' ? 100 : 12,
      });
      setBusinesses(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load local businesses.'));
    } finally {
      setLoading(false);
    }
  }, [filters, viewMode, toast]);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  const updateFilter = (key, val) => setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Local Business Directory"
        subtitle="Discover verified neighborhood shops, services, and small-scale enterprises."
        actions={
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'grid' ? 'bg-[#142B4A] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'map' ? 'bg-[#142B4A] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Map className="h-3.5 w-3.5" /> Map View
            </button>
          </div>
        }
      />

      {/* Search & Filter Bar */}
      <div className="card mb-6 grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search by business name, product, or description..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
        </div>
        <div className="md:col-span-3">
          <select
            className="input"
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="relative md:col-span-4">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Filter by street or neighborhood..."
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading local businesses..." />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching businesses found"
          description="Try broadening your search terms or clearing the category and location filters."
          action={
            <button
              onClick={() => setFilters({ search: '', category: 'all', location: '', page: 1 })}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : viewMode === 'map' ? (
        <div className="card p-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Showing {businesses.filter((b) => b.latitude != null).length} mapped local businesses
          </p>
          <IssueMap points={businesses} mode="business" height="480px" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((biz) => (
              <Link
                key={biz.business_id}
                to={`/businesses/${biz.business_id}`}
                className="card-hover flex flex-col overflow-hidden"
              >
                <div className="relative h-40 bg-gradient-to-br from-[#142B4A] to-[#2563EB]">
                  {biz.image_url ? (
                    <img
                      src={biz.image_url}
                      alt={biz.business_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-white/80">
                      <Store className="h-10 w-10 text-[#14B8A6]" />
                      <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                        {biz.category}
                      </span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#142B4A] shadow-sm">
                    {biz.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-bold text-[#142B4A]">{biz.business_name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {biz.description || 'Verified local enterprise serving the community.'}
                  </p>
                  <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      <span className="truncate">{biz.address}</span>
                    </p>
                    {biz.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" />
                        {biz.phone}
                      </p>
                    )}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Package className="h-3.5 w-3.5 text-[#2563EB]" />
                      {biz.product_count} listings
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-slate-400" />
                      {biz.views_count} views
                    </span>
                  </div>
                </div>
              </Link>
            ))}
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

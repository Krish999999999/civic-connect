import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Store, Package, Eye, ArrowRight, PlusCircle, ExternalLink } from 'lucide-react';
import { businessApi, extractErrorMessage } from '../../services/api';
import {
  KpiCard,
  PageHeader,
  BusinessStatusBadge,
  LoadingSpinner,
  EmptyState,
  formatCurrency,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';

export default function BusinessDashboardPage() {
  const toast = useToast();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const listRes = await businessApi.list({ mine: 'true', includeAll: 'true', limit: 10 });
      const mine = listRes.data.data?.[0];
      if (mine) {
        const detail = await businessApi.get(mine.business_id, { trackView: 'false' });
        setBusiness(detail.data.data);
      } else {
        setBusiness(null);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSpinner />;

  if (!business) {
    return (
      <div>
        <PageHeader
          title="Small Business Dashboard"
          subtitle="Register your business to appear in the CivicConnect public directory."
        />
        <EmptyState
          icon={Store}
          title="You haven't registered a business yet"
          description="Create your business profile with address, operating hours, photos, and product listings so local citizens can discover you."
          action={
            <Link to="/business/profile" className="btn-primary">
              <PlusCircle className="h-4 w-4" /> Register My Business
            </Link>
          }
        />
      </div>
    );
  }

  const inStockCount = (business.products || []).filter((p) =>
    ['In Stock', 'Available'].includes(p.availability)
  ).length;

  return (
    <div>
      <PageHeader
        title={business.business_name}
        subtitle={`${business.category} · ${business.address}`}
        actions={
          <>
            <Link to={`/businesses/${business.business_id}`} className="btn-secondary">
              <ExternalLink className="h-4 w-4" /> View Public Page
            </Link>
            <Link to="/business/products" className="btn-primary">
              <Package className="h-4 w-4" /> Manage Listings
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Profile Views"
          value={business.views_count}
          icon={Eye}
          tone="blue"
          subtitle="Citizen directory visits"
        />
        <KpiCard
          title="Total Listings"
          value={business.products?.length || 0}
          icon={Package}
          tone="navy"
          subtitle="Products & services"
        />
        <KpiCard
          title="Available Now"
          value={inStockCount}
          icon={Store}
          tone="teal"
          subtitle="In stock / active"
        />
        <div className="card-hover flex flex-col justify-between p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Directory Status
          </p>
          <div className="mt-2">
            <BusinessStatusBadge status={business.status} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {business.status === 'Active'
              ? 'Visible to all citizens'
              : 'Managed by municipal admin'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B4A]">Recent Products &amp; Services</h2>
            <Link to="/business/products" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {!business.products?.length ? (
            <p className="text-sm text-slate-500">No listings added yet. Click &ldquo;Manage Listings&rdquo; to add products or services.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {business.products.slice(0, 5).map((p) => (
                <div key={p.product_id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{p.product_name}</p>
                    <p className="text-xs text-slate-500">{p.availability}</p>
                  </div>
                  <span className="tabular-nums text-sm font-bold text-[#142B4A]">
                    {formatCurrency(p.price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card space-y-4 p-6">
          <h2 className="text-base font-bold text-[#142B4A]">Profile Overview</h2>
          <div className="space-y-2.5 text-sm text-slate-600">
            <p><span className="font-semibold text-slate-800">Phone:</span> {business.phone || 'Not set'}</p>
            <p><span className="font-semibold text-slate-800">Email:</span> {business.email || 'Not set'}</p>
            <p><span className="font-semibold text-slate-800">Hours:</span> {business.operating_hours || 'Not set'}</p>
          </div>
          <Link to="/business/profile" className="btn-secondary w-full">
            Edit Business Profile
          </Link>
        </div>
      </div>
    </div>
  );
}

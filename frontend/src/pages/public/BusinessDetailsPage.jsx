import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Clock,
  Store,
  Eye,
  Package,
} from 'lucide-react';
import { businessApi, extractErrorMessage } from '../../services/api';
import { BusinessStatusBadge, LoadingSpinner, formatCurrency } from '../../components/UI';
import { IssueMap } from '../../components/MapComponents';
import { useToast } from '../../context/ToastContext';

export default function BusinessDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    businessApi
      .get(id)
      .then((res) => setBusiness(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err, 'Could not load business details.')))
      .finally(() => setLoading(false));
  }, [id, toast]);

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-8"><LoadingSpinner /></div>;
  if (!business) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-slate-600">Business not found.</p>
        <Link to="/businesses" className="btn-primary mt-4">Back to Directory</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/businesses" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#142B4A]">
        <ArrowLeft className="h-4 w-4" /> Back to Business Directory
      </Link>

      <div className="card overflow-hidden">
        <div className="relative h-48 bg-gradient-to-br from-[#142B4A] via-[#1D3D66] to-[#2563EB] sm:h-56">
          {business.image_url ? (
            <img src={business.image_url} alt={business.business_name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Store className="h-16 w-16 text-[#14B8A6]/80" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1626]/70 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold backdrop-blur">
                {business.category}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{business.business_name}</h1>
            </div>
            <div className="flex items-center gap-2">
              <BusinessStatusBadge status={business.status} />
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold backdrop-blur">
                <Eye className="h-3.5 w-3.5" /> {business.views_count} views
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-3 lg:p-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#142B4A]">About</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {business.description || 'No description provided yet.'}
              </p>
            </div>

            <div>
              <div className="mb-4 flex items-center gap-2">
                <Package className="h-5 w-5 text-[#2563EB]" />
                <h2 className="text-lg font-bold text-[#142B4A]">
                  Products &amp; Services ({business.products?.length || 0})
                </h2>
              </div>

              {!business.products?.length ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  No products or services listed yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {business.products.map((prod) => (
                    <div key={prod.product_id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-[#142B4A]">{prod.product_name}</h3>
                        <span className="tabular-nums whitespace-nowrap text-sm font-bold text-[#2563EB]">
                          {formatCurrency(prod.price)}
                        </span>
                      </div>
                      {prod.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{prod.description}</p>
                      )}
                      <span
                        className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          ['In Stock', 'Available'].includes(prod.availability)
                            ? 'bg-emerald-50 text-emerald-700'
                            : prod.availability === 'On Order'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {prod.availability}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-3.5">
              <h3 className="text-sm font-bold uppercase tracking-wide text-[#142B4A]">
                Business Contact
              </h3>
              <p className="flex items-start gap-2.5 text-sm text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <span>{business.address}</span>
              </p>
              {business.phone && (
                <p className="flex items-center gap-2.5 text-sm text-slate-700">
                  <Phone className="h-4 w-4 shrink-0 text-[#14B8A6]" />
                  <span>{business.phone}</span>
                </p>
              )}
              {business.email && (
                <p className="flex items-center gap-2.5 text-sm text-slate-700">
                  <Mail className="h-4 w-4 shrink-0 text-[#2563EB]" />
                  <span className="break-all">{business.email}</span>
                </p>
              )}
              {business.operating_hours && (
                <p className="flex items-start gap-2.5 text-sm text-slate-700">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{business.operating_hours}</span>
                </p>
              )}
            </div>

            {business.latitude != null && business.longitude != null && (
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Map Location
                </h3>
                <IssueMap points={[business]} mode="business" height="220px" zoom={14} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Upload, Navigation, Store } from 'lucide-react';
import { businessApi, extractErrorMessage } from '../../services/api';
import { PageHeader, LoadingSpinner } from '../../components/UI';
import { MapPicker } from '../../components/MapComponents';
import { useToast } from '../../context/ToastContext';

const BUSINESS_CATEGORIES = [
  'Cafe & Bakery',
  'Grocery & Organic',
  'Hardware & Home',
  'Health & Pharmacy',
  'Automotive',
  'Electronics & Repair',
  'Retail & Gifts',
  'Services & Apparel',
  'Fitness & Wellness',
  'Restaurant & Food',
  'Professional Services',
  'Other',
];

export default function ManageBusinessProfilePage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [businessId, setBusinessId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [form, setForm] = useState({
    business_name: '',
    category: BUSINESS_CATEGORIES[0],
    description: '',
    address: '',
    latitude: '30.2672',
    longitude: '-97.7431',
    phone: '',
    email: '',
    operating_hours: '',
  });

  useEffect(() => {
    businessApi
      .list({ mine: 'true', includeAll: 'true', limit: 5 })
      .then((res) => {
        const b = res.data.data?.[0];
        if (b) {
          setBusinessId(b.business_id);
          setForm({
            business_name: b.business_name || '',
            category: b.category || BUSINESS_CATEGORIES[0],
            description: b.description || '',
            address: b.address || '',
            latitude: b.latitude != null ? String(b.latitude) : '30.2672',
            longitude: b.longitude != null ? String(b.longitude) : '-97.7431',
            phone: b.phone || '',
            email: b.email || '',
            operating_hours: b.operating_hours || '',
          });
          setPreviewUrl(b.image_url || '');
        }
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const useGps = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        toast.success('Location coordinates updated.');
      },
      () => toast.warning('Unable to read GPS location. Click the map instead.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v != null) fd.append(k, v);
      });
      if (imageFile) fd.append('image', imageFile);

      if (businessId) {
        await businessApi.update(businessId, fd);
        toast.success('Business profile updated!');
      } else {
        const res = await businessApi.create(fd);
        setBusinessId(res.data.data.business_id);
        toast.success('Business registered and published to directory!');
        navigate('/business/dashboard');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title={businessId ? 'Manage Business Profile' : 'Register Your Business'}
        subtitle="Keep your storefront details, contact info, hours, and map pin accurate for local customers."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card space-y-4 p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Business Name *</label>
              <input
                required
                className="input"
                placeholder="e.g. Harbor Street Bakery"
                value={form.business_name}
                onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Category *</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Tell citizens what makes your business special..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Phone Number</label>
              <input
                className="input"
                placeholder="512-555-1200"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Business Email</label>
              <input
                type="email"
                className="input"
                placeholder="hello@yourbusiness.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Operating Hours</label>
            <input
              className="input"
              placeholder="Mon-Sat: 8:00 AM - 6:00 PM"
              value={form.operating_hours}
              onChange={(e) => setForm((f) => ({ ...f, operating_hours: e.target.value }))}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0">Street Address *</label>
              <button type="button" onClick={useGps} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline">
                <Navigation className="h-3 w-3" /> Use GPS
              </button>
            </div>
            <input
              required
              className="input"
              placeholder="812 Congress Ave, Austin, TX"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>

          <MapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={(lat, lng) =>
              setForm((f) => ({ ...f, latitude: String(lat), longitude: String(lng) }))
            }
            height="240px"
          />

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary px-6">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : businessId ? 'Save Profile Changes' : 'Register Business'}
            </button>
          </div>
        </div>

        <div className="card space-y-4 p-6 h-fit">
          <h3 className="text-base font-bold text-[#142B4A]">Cover / Storefront Image</h3>
          <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {previewUrl ? (
              <img src={previewUrl} alt="Storefront preview" className="h-full w-full object-cover" />
            ) : (
              <div className="text-center text-slate-400">
                <Store className="mx-auto h-10 w-10" />
                <p className="mt-1 text-xs">No image uploaded</p>
              </div>
            )}
          </div>
          <label className="btn-secondary w-full cursor-pointer">
            <Upload className="h-4 w-4" /> Upload Image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleImage}
            />
          </label>
          <p className="text-xs text-slate-500">Recommended landscape photo (JPEG, PNG, or WEBP, max 5MB).</p>
        </div>
      </form>
    </div>
  );
}

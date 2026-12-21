import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  Upload,
  X,
  Send,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { complaintApi, metaApi, extractErrorMessage } from '../../services/api';
import { MapPicker } from '../../components/MapComponents';
import { PageHeader } from '../../components/UI';
import { useToast } from '../../context/ToastContext';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function SubmitComplaintPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    priority: 'Medium',
    address: '',
    latitude: '30.2672',
    longitude: '-97.7431',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    metaApi
      .categories()
      .then((res) => {
        const list = res.data.data || [];
        setCategories(list);
        if (list.length) {
          setForm((prev) => ({ ...prev, category_id: String(list[0].category_id) }));
        }
      })
      .catch(() => toast.error('Unable to load complaint categories.'));
  }, [toast]);

  const selectedCategory = categories.find(
    (c) => String(c.category_id) === String(form.category_id)
  );

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      return toast.warning('Geolocation is not supported by your browser. Click the map to set coordinates.');
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        toast.success('GPS coordinates captured!');
        setLocating(false);
      },
      () => {
        toast.warning('Location permission denied. Click directly on the map or enter coordinates manually.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    const combined = [...files, ...selected].slice(0, 5);
    setFiles(combined);

    // Build preview URLs safely
    const urls = combined.map((file) => URL.createObjectURL(file));
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPreviews(urls);
    e.target.value = '';
  };

  const removeFile = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category_id', form.category_id);
      fd.append('priority', form.priority);
      fd.append('address', form.address);
      if (form.latitude !== '') fd.append('latitude', form.latitude);
      if (form.longitude !== '') fd.append('longitude', form.longitude);
      files.forEach((file) => fd.append('images', file));

      const res = await complaintApi.create(fd);
      const created = res.data.data;
      toast.success(res.data.message);
      if (res.data.warning) {
        toast.warning(`Note: ${res.data.warning.reason} (${res.data.warning.tracking_id})`, 7000);
      }
      navigate(`/complaints/${created.complaint_id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Report a Municipal Issue"
        subtitle="Provide accurate details, photo evidence, and a pinned location to speed up resolution."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Form Fields */}
        <div className="space-y-5 lg:col-span-2">
          <div className="card space-y-4 p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Issue Details</h2>

            <div>
              <label className="label" htmlFor="c-title">Complaint Title *</label>
              <input
                id="c-title"
                required
                minLength={4}
                maxLength={200}
                className="input"
                placeholder="e.g. Deep pothole outside 410 Congress Ave"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-category">Issue Category *</label>
                <select
                  id="c-category"
                  required
                  className="input"
                  value={form.category_id}
                  onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                >
                  {categories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.category_name}
                    </option>
                  ))}
                </select>
                {selectedCategory && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-[#14B8A6]" />
                    Standard SLA target: {selectedCategory.sla_hours} hours (adjusted by priority)
                  </p>
                )}
              </div>

              <div>
                <label className="label" htmlFor="c-priority">Priority Level *</label>
                <select
                  id="c-priority"
                  className="input"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="c-desc">Detailed Description *</label>
              <textarea
                id="c-desc"
                required
                minLength={10}
                rows={4}
                className="input resize-y"
                placeholder="Describe the size, severity, safety hazard, and any nearby landmarks..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>

          {/* Location Card */}
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142B4A]">Location &amp; GPS Pin</h2>
              </div>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locating}
                className="btn-secondary py-1.5 text-xs"
              >
                <Navigation className="h-3.5 w-3.5 text-[#14B8A6]" />
                {locating ? 'Locating...' : 'Use My GPS Location'}
              </button>
            </div>

            <div>
              <label className="label" htmlFor="c-address">Street Address / Landmark *</label>
              <input
                id="c-address"
                required
                className="input"
                placeholder="e.g. 410 Congress Ave, Downtown, Austin, TX"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="c-lat">Latitude</label>
                <input
                  id="c-lat"
                  type="number"
                  step="any"
                  className="input font-mono text-xs"
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                />
              </div>
              <div>
                <label className="label" htmlFor="c-lng">Longitude</label>
                <input
                  id="c-lng"
                  type="number"
                  step="any"
                  className="input font-mono text-xs"
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                />
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Click anywhere on the map or drag the blue pin to adjust exact coordinates.
            </p>
            <MapPicker
              latitude={form.latitude}
              longitude={form.longitude}
              onChange={(lat, lng) =>
                setForm((f) => ({ ...f, latitude: String(lat), longitude: String(lng) }))
              }
              height="270px"
            />
          </div>
        </div>

        {/* Right Column: Photos & Submit */}
        <div className="space-y-5">
          <div className="card space-y-4 p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Photo Attachments</h2>
            <p className="text-xs text-slate-500">
              Attach up to 5 photos (JPEG, PNG, WEBP, max 5MB each).
            </p>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center transition hover:border-[#2563EB] hover:bg-blue-50/40">
              <Upload className="h-7 w-7 text-slate-400" />
              <span className="mt-2 text-sm font-semibold text-slate-700">Click to upload images</span>
              <span className="mt-0.5 text-xs text-slate-500">{files.length}/5 selected</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={handleFileSelect}
              />
            </label>

            {previews.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {previews.map((url, idx) => (
                  <div key={url} className="group relative overflow-hidden rounded-xl border border-slate-200">
                    <img src={url} alt={`Preview ${idx + 1}`} className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white transition hover:bg-rose-600"
                      aria-label="Remove image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card space-y-4 border-blue-100 bg-blue-50/40 p-6">
            <div className="flex items-start gap-2.5 text-xs text-slate-600">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>
                CivicConnect automatically checks nearby open reports to prevent duplicate dispatches and assigns a unique tracking ID immediately.
              </span>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting Report...' : 'Submit Civic Report'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

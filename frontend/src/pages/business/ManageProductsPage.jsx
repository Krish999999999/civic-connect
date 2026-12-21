import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Package, Store } from 'lucide-react';
import { businessApi, extractErrorMessage } from '../../services/api';
import {
  PageHeader,
  LoadingSpinner,
  EmptyState,
  Modal,
  formatCurrency,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';

const AVAILABILITY_OPTIONS = ['In Stock', 'Available', 'On Order', 'Out of Stock', 'Unavailable'];

export default function ManageProductsPage() {
  const toast = useToast();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    product_name: '',
    description: '',
    price: '0',
    availability: 'In Stock',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const listRes = await businessApi.list({ mine: 'true', includeAll: 'true', limit: 5 });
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

  const openCreate = () => {
    setEditing(null);
    setForm({ product_name: '', description: '', price: '', availability: 'In Stock' });
    setModalOpen(true);
  };

  const openEdit = (prod) => {
    setEditing(prod);
    setForm({
      product_name: prod.product_name,
      description: prod.description || '',
      price: String(prod.price),
      availability: prod.availability,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price || 0) };
      if (editing) {
        await businessApi.updateProduct(editing.product_id, payload);
        toast.success('Listing updated.');
      } else {
        await businessApi.addProduct(business.business_id, payload);
        toast.success('Product/service added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product/service listing?')) return;
    try {
      await businessApi.deleteProduct(id);
      toast.success('Listing deleted.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner />;

  if (!business) {
    return (
      <EmptyState
        icon={Store}
        title="Register your business first"
        description="You need an active business profile before adding products and services."
        action={<Link to="/business/profile" className="btn-primary">Register Business</Link>}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Products & Services"
        subtitle={`Managing listings for ${business.business_name}`}
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Listing
          </button>
        }
      />

      {!business.products?.length ? (
        <EmptyState
          icon={Package}
          title="No products or services yet"
          description="Add your catalog items, prices, and availability status for local citizens to browse."
          action={
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add First Listing
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {business.products.map((prod) => (
            <div key={prod.product_id} className="card-hover flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-[#142B4A]">{prod.product_name}</h3>
                <span className="tabular-nums whitespace-nowrap text-base font-bold text-[#2563EB]">
                  {formatCurrency(prod.price)}
                </span>
              </div>
              <p className="mt-2 flex-1 text-sm text-slate-600">
                {prod.description || 'No description provided.'}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    ['In Stock', 'Available'].includes(prod.availability)
                      ? 'bg-emerald-50 text-emerald-700'
                      : prod.availability === 'On Order'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {prod.availability}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(prod)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-[#2563EB]"
                    title="Edit listing"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(prod.product_id)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Delete listing"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Product / Service' : 'Add Product / Service'}
        subtitle="Changes appear immediately in the public business directory."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Name *</label>
            <input
              required
              className="input"
              placeholder="e.g. Organic Cold Brew"
              value={form.product_name}
              onChange={(e) => setForm((f) => ({ ...f, product_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Briefly describe this product or service..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Price (USD) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                className="input"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Availability</label>
              <select
                className="input"
                value={form.availability}
                onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
              >
                {AVAILABILITY_OPTIONS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Listing'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

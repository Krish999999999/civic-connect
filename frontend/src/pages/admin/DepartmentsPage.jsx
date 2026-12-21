import { useEffect, useState, useCallback } from 'react';
import { Landmark, Plus, Pencil, Trash2, Mail } from 'lucide-react';
import { adminApi, extractErrorMessage } from '../../services/api';
import { PageHeader, LoadingSpinner, Modal } from '../../components/UI';
import { useToast } from '../../context/ToastContext';

export default function DepartmentsPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ department_name: '', description: '', contact_email: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.departments();
      setDepartments(res.data.data || []);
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
    setForm({ department_name: '', description: '', contact_email: '' });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      department_name: d.department_name,
      description: d.description || '',
      contact_email: d.contact_email || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateDepartment(editing.department_id, form);
        toast.success('Department updated.');
      } else {
        await adminApi.createDepartment(form);
        toast.success('Department added.');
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
    if (!window.confirm('Delete this department?')) return;
    try {
      await adminApi.deleteDepartment(id);
      toast.success('Department deleted.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Department Management"
        subtitle="Manage municipal departments responsible for resolving citizen complaints."
        actions={
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Department
          </button>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => {
            const rate = d.assigned_count ? Math.round((d.resolved_count / d.assigned_count) * 100) : 0;
            return (
              <div key={d.department_id} className="card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#142B4A]/10 text-[#142B4A]">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(d)} className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(d.department_id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-3 text-base font-bold text-[#142B4A]">{d.department_name}</h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600">{d.description || 'No description.'}</p>
                {d.contact_email && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <Mail className="h-3.5 w-3.5 text-[#2563EB]" /> {d.contact_email}
                  </p>
                )}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>{d.resolved_count} / {d.assigned_count} resolved</span>
                    <span className="font-bold text-teal-700">{rate}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#14B8A6]" style={{ width: `${rate}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'Create Department'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Department Name *</label>
            <input
              required
              className="input"
              placeholder="e.g. Urban Forestry"
              value={form.department_name}
              onChange={(e) => setForm((f) => ({ ...f, department_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Contact Email</label>
            <input
              type="email"
              className="input"
              placeholder="dept@civicconnect.gov"
              value={form.contact_email}
              onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Scope of responsibilities..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

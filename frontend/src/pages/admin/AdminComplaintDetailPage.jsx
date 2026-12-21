import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  MapPin,
  User,
  Calendar,
  Clock,
  Save,
  Trash2,
  Send,
} from 'lucide-react';
import { complaintApi, metaApi, extractErrorMessage } from '../../services/api';
import {
  StatusBadge,
  PriorityBadge,
  SlaBadge,
  LoadingSpinner,
  StarRating,
  formatDateTime,
} from '../../components/UI';
import { StatusWorkflowStepper, AuditTimeline } from '../../components/StatusTimeline';
import { IssueMap } from '../../components/MapComponents';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function AdminComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [assignForm, setAssignForm] = useState({ department_id: '', priority: 'Medium', sla_deadline: '', remarks: '' });
  const [statusForm, setStatusForm] = useState({ status: 'Under Review', priority: 'Medium', remarks: '', rejection_reason: '' });
  const [savingAssign, setSavingAssign] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const load = useCallback(async () => {
    try {
      const [cRes, dRes] = await Promise.all([complaintApi.get(id), metaApi.departments()]);
      const c = cRes.data.data;
      const depts = dRes.data.data || [];
      setComplaint(c);
      setDepartments(depts);
      setAssignForm({
        department_id: c.assignment?.department_id
          ? String(c.assignment.department_id)
          : depts[0]
            ? String(depts[0].department_id)
            : '',
        priority: c.priority,
        sla_deadline: c.sla_deadline ? c.sla_deadline.slice(0, 16) : '',
        remarks: '',
      });
      setStatusForm({
        status: c.status,
        priority: c.priority,
        remarks: '',
        rejection_reason: c.rejection_reason || '',
      });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSavingAssign(true);
    try {
      const res = await complaintApi.assign(complaint.complaint_id, {
        department_id: Number(assignForm.department_id),
        priority: assignForm.priority,
        sla_deadline: assignForm.sla_deadline ? new Date(assignForm.sla_deadline).toISOString() : undefined,
        remarks: assignForm.remarks,
      });
      setComplaint(res.data.data);
      setAssignForm((f) => ({ ...f, remarks: '' }));
      toast.success('Department assigned and SLA updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingAssign(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (statusForm.status === 'Rejected' && !statusForm.rejection_reason.trim()) {
      return toast.warning('Please provide a reason for rejecting this complaint.');
    }
    setSavingStatus(true);
    try {
      const res = await complaintApi.updateStatus(complaint.complaint_id, {
        status: statusForm.status,
        priority: statusForm.priority,
        remarks: statusForm.remarks,
        rejection_reason: statusForm.status === 'Rejected' ? statusForm.rejection_reason : undefined,
      });
      setComplaint(res.data.data);
      setStatusForm((f) => ({ ...f, remarks: '' }));
      toast.success(`Complaint updated to ${statusForm.status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this complaint record?')) return;
    try {
      await complaintApi.remove(complaint.complaint_id);
      toast.success('Complaint deleted.');
      navigate('/admin/complaints');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading || !complaint) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/complaints" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#142B4A]">
          <ArrowLeft className="h-4 w-4" /> Back to Queue
        </Link>
        <button onClick={handleDelete} className="btn-secondary border-rose-200 py-1.5 text-xs text-rose-600 hover:bg-rose-50">
          <Trash2 className="h-3.5 w-3.5" /> Delete Ticket
        </button>
      </div>

      {/* Header */}
      <div className="card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-[#2563EB]">
                {complaint.tracking_id}
              </span>
              <span className="text-xs font-semibold text-slate-500">{complaint.category_name}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[#142B4A]">{complaint.title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{complaint.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
            <SlaBadge slaStatus={complaint.sla_status} />
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <StatusWorkflowStepper currentStatus={complaint.status} rejectionReason={complaint.rejection_reason} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Controls + Evidence + Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Assign Department Card */}
            <form onSubmit={handleAssign} className="card space-y-3.5 p-5">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#2563EB]" />
                <h2 className="text-base font-bold text-[#142B4A]">Assign Department &amp; SLA</h2>
              </div>
              <div>
                <label className="label">Department</label>
                <select
                  required
                  className="input"
                  value={assignForm.department_id}
                  onChange={(e) => setAssignForm((f) => ({ ...f, department_id: e.target.value }))}
                >
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Priority</label>
                <select
                  className="input"
                  value={assignForm.priority}
                  onChange={(e) => setAssignForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">SLA Deadline</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={assignForm.sla_deadline}
                  onChange={(e) => setAssignForm((f) => ({ ...f, sla_deadline: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Assignment Remarks</label>
                <input
                  className="input"
                  placeholder="Optional dispatch notes..."
                  value={assignForm.remarks}
                  onChange={(e) => setAssignForm((f) => ({ ...f, remarks: e.target.value }))}
                />
              </div>
              <button type="submit" disabled={savingAssign} className="btn-navy w-full">
                <Send className="h-4 w-4" /> {savingAssign ? 'Assigning...' : 'Save Assignment'}
              </button>
            </form>

            {/* Update Status Card */}
            <form onSubmit={handleStatusUpdate} className="card space-y-3.5 p-5">
              <div className="flex items-center gap-2">
                <Save className="h-5 w-5 text-[#14B8A6]" />
                <h2 className="text-base font-bold text-[#142B4A]">Update Status</h2>
              </div>
              <div>
                <label className="label">Workflow Status</label>
                <select
                  className="input"
                  value={statusForm.status}
                  onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Priority Override</label>
                <select
                  className="input"
                  value={statusForm.priority}
                  onChange={(e) => setStatusForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              {statusForm.status === 'Rejected' && (
                <div>
                  <label className="label text-rose-600">Rejection Reason *</label>
                  <textarea
                    rows={2}
                    required
                    className="input border-rose-300"
                    placeholder="Explain why this report is rejected..."
                    value={statusForm.rejection_reason}
                    onChange={(e) => setStatusForm((f) => ({ ...f, rejection_reason: e.target.value }))}
                  />
                </div>
              )}
              <div>
                <label className="label">Audit Remarks</label>
                <textarea
                  rows={2}
                  className="input"
                  placeholder="Describe crew progress or resolution notes..."
                  value={statusForm.remarks}
                  onChange={(e) => setStatusForm((f) => ({ ...f, remarks: e.target.value }))}
                />
              </div>
              <button type="submit" disabled={savingStatus} className="btn-primary w-full">
                <Save className="h-4 w-4" /> {savingStatus ? 'Updating...' : 'Apply Status Update'}
              </button>
            </form>
          </div>

          {complaint.images?.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 text-base font-bold text-[#142B4A]">Submitted Evidence</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {complaint.images.map((img) => (
                  <a key={img.image_id} href={img.image_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200">
                    <img src={img.image_url} alt="Evidence" className="h-32 w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="card p-6">
            <h2 className="mb-4 text-base font-bold text-[#142B4A]">Audit History</h2>
            <AuditTimeline history={complaint.history} />
          </div>
        </div>

        {/* Right: Metadata & Map */}
        <div className="space-y-5">
          <div className="card space-y-3.5 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#142B4A]">Reporter &amp; SLA</h3>
            <div className="flex items-start gap-2.5 text-sm">
              <User className="mt-0.5 h-4 w-4 text-[#2563EB]" />
              <div>
                <p className="font-semibold text-slate-900">{complaint.citizen_name}</p>
                <p className="text-xs text-slate-500">{complaint.citizen_email}</p>
                {complaint.citizen_phone && <p className="text-xs text-slate-500">{complaint.citizen_phone}</p>}
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>{complaint.address}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <Calendar className="mt-0.5 h-4 w-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Submitted</p>
                <p className="font-medium">{formatDateTime(complaint.submitted_at)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <Clock className="mt-0.5 h-4 w-4 text-amber-500" />
              <div>
                <p className="text-xs text-slate-500">SLA Deadline</p>
                <p className="font-medium">{formatDateTime(complaint.sla_deadline)}</p>
              </div>
            </div>
            {complaint.assignment && (
              <div className="rounded-xl bg-blue-50/70 p-3 text-xs">
                <p className="font-semibold text-[#142B4A]">Assigned: {complaint.assignment.department_name}</p>
                <p className="mt-0.5 text-slate-600">{formatDateTime(complaint.assignment.assigned_at)}</p>
              </div>
            )}
          </div>

          {complaint.feedback && (
            <div className="card border-teal-200 bg-teal-50/40 p-5">
              <h3 className="text-sm font-bold text-[#142B4A]">Citizen Feedback</h3>
              <div className="mt-2"><StarRating value={complaint.feedback.rating} readonly /></div>
              {complaint.feedback.comments && (
                <p className="mt-2 text-xs text-slate-700">&ldquo;{complaint.feedback.comments}&rdquo;</p>
              )}
            </div>
          )}

          {complaint.latitude != null && complaint.longitude != null && (
            <div className="card p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Location Map</h3>
              <IssueMap points={[complaint]} height="220px" zoom={14} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

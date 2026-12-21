import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Building2,
  Clock,
  MessageSquare,
  Send,
  RefreshCw,
} from 'lucide-react';
import { complaintApi, extractErrorMessage } from '../../services/api';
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
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submittingFb, setSubmittingFb] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await complaintApi.get(id);
      setComplaint(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to load complaint.'));
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  const handleFeedback = async (e) => {
    e.preventDefault();
    setSubmittingFb(true);
    try {
      const res = await complaintApi.feedback(complaint.complaint_id, { rating, comments });
      setComplaint(res.data.data);
      toast.success('Feedback submitted! Thank you for helping improve civic services.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingFb(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!complaint) {
    return (
      <div className="card p-10 text-center">
        <p className="text-slate-600">Complaint not found.</p>
        <Link to="/citizen/complaints" className="btn-primary mt-4">Back to My Complaints</Link>
      </div>
    );
  }

  const canSubmitFeedback =
    ['Resolved', 'Closed'].includes(complaint.status) &&
    !complaint.feedback &&
    (user?.role === 'citizen' || user?.user_id === complaint.user_id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={user?.role === 'admin' ? '/admin/complaints' : '/citizen/complaints'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#142B4A]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Complaints
        </Link>
        <button onClick={load} className="btn-secondary py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      </div>

      {/* Header Summary */}
      <div className="card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-[#2563EB]">
                {complaint.tracking_id}
              </span>
              <span className="text-xs font-semibold text-slate-500">{complaint.category_name}</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-[#142B4A]">{complaint.title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              {complaint.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
            <SlaBadge slaStatus={complaint.sla_status} />
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-6">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
            Resolution Workflow Progress
          </h2>
          <StatusWorkflowStepper
            currentStatus={complaint.status}
            rejectionReason={complaint.rejection_reason}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Attached Photos */}
          {complaint.images?.length > 0 && (
            <div className="card p-6">
              <h2 className="mb-4 text-base font-bold text-[#142B4A]">
                Attached Evidence ({complaint.images.length})
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {complaint.images.map((img) => (
                  <a
                    key={img.image_id}
                    href={img.image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-200 transition hover:opacity-90"
                  >
                    <img src={img.image_url} alt="Complaint evidence" className="h-36 w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Status History Timeline */}
          <div className="card p-6">
            <h2 className="mb-4 text-base font-bold text-[#142B4A]">Audit History &amp; Updates</h2>
            <AuditTimeline history={complaint.history} />
          </div>

          {/* Citizen Feedback */}
          {complaint.feedback ? (
            <div className="card border-teal-200 bg-teal-50/40 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#142B4A]">Citizen Resolution Feedback</h2>
                <StarRating value={complaint.feedback.rating} readonly />
              </div>
              {complaint.feedback.comments && (
                <p className="mt-2.5 text-sm text-slate-700">&ldquo;{complaint.feedback.comments}&rdquo;</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Submitted {formatDateTime(complaint.feedback.created_at)}
              </p>
            </div>
          ) : (
            canSubmitFeedback && (
              <form onSubmit={handleFeedback} className="card space-y-4 border-blue-200 bg-blue-50/30 p-6">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-[#2563EB]" />
                  <h2 className="text-base font-bold text-[#142B4A]">Rate This Resolution</h2>
                </div>
                <p className="text-xs text-slate-600">
                  Your issue has been resolved. Let the municipal team know how they performed.
                </p>
                <div>
                  <label className="label">Satisfaction Rating</label>
                  <StarRating value={rating} onChange={setRating} size="h-7 w-7" />
                </div>
                <div>
                  <label className="label">Comments (Optional)</label>
                  <textarea
                    rows={3}
                    className="input"
                    placeholder="Share details about response speed or work quality..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={submittingFb} className="btn-primary">
                  <Send className="h-4 w-4" />
                  {submittingFb ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            )
          )}
        </div>

        {/* Metadata Sidebar */}
        <div className="space-y-5">
          <div className="card space-y-3.5 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#142B4A]">
              Report Details
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>{complaint.address}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Submitted</p>
                <p className="font-medium">{formatDateTime(complaint.submitted_at)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs text-slate-500">SLA Deadline</p>
                <p className="font-medium">{formatDateTime(complaint.sla_deadline)}</p>
              </div>
            </div>
            {complaint.resolved_at && (
              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div>
                  <p className="text-xs text-slate-500">Resolved At</p>
                  <p className="font-medium">{formatDateTime(complaint.resolved_at)}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2.5 text-sm text-slate-700">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#142B4A]" />
              <div>
                <p className="text-xs text-slate-500">Assigned Department</p>
                <p className="font-semibold text-[#142B4A]">
                  {complaint.assignment?.department_name || 'Pending assignment'}
                </p>
              </div>
            </div>
          </div>

          {complaint.latitude != null && complaint.longitude != null && (
            <div className="card p-4">
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                Pinned Coordinates
              </h3>
              <IssueMap points={[complaint]} height="220px" zoom={14} />
              <p className="mt-2 font-mono text-[11px] text-slate-500">
                {complaint.latitude.toFixed(6)}, {complaint.longitude.toFixed(6)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

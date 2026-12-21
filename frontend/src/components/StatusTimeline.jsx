import { CheckCircle2, Circle, XCircle, Clock } from 'lucide-react';
import { formatDateTime } from './UI';

const WORKFLOW_STEPS = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export function StatusWorkflowStepper({ currentStatus, rejectionReason }) {
  if (currentStatus === 'Rejected') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
        <div className="flex items-start gap-3">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="text-sm font-semibold text-rose-800">Complaint Rejected</p>
            <p className="mt-1 text-sm text-rose-700">
              {rejectionReason || 'This complaint was rejected by a municipal administrator.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const activeIdx = WORKFLOW_STEPS.indexOf(currentStatus);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[600px] items-center justify-between gap-2">
        {WORKFLOW_STEPS.map((step, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <div key={step} className="relative flex flex-1 flex-col items-center">
              {idx < WORKFLOW_STEPS.length - 1 && (
                <div
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${
                    idx < activeIdx ? 'bg-[#14B8A6]' : 'bg-slate-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                  isCompleted
                    ? 'border-[#14B8A6] bg-[#14B8A6] text-white'
                    : isCurrent
                      ? 'border-[#2563EB] bg-[#2563EB] text-white ring-4 ring-blue-100'
                      : 'border-slate-200 bg-white text-slate-300'
                }`}
              >
                {isCompleted || isCurrent ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Circle className="h-3 w-3" />
                )}
              </div>
              <span
                className={`mt-2 text-center text-xs font-semibold ${
                  isCurrent ? 'text-[#2563EB]' : isCompleted ? 'text-teal-700' : 'text-slate-400'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AuditTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No status history recorded yet.</p>;
  }

  return (
    <div className="space-y-4">
      {history.map((entry, idx) => (
        <div key={entry.history_id || idx} className="relative flex gap-3.5">
          {idx < history.length - 1 && (
            <div className="absolute left-[11px] top-6 h-full w-0.5 bg-slate-200" />
          )}
          <div
            className={`relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
              entry.new_status === 'Rejected'
                ? 'border-rose-500 bg-rose-50 text-rose-600'
                : ['Resolved', 'Closed'].includes(entry.new_status)
                  ? 'border-teal-500 bg-teal-50 text-teal-600'
                  : 'border-blue-500 bg-blue-50 text-blue-600'
            }`}
          >
            <Clock className="h-3 w-3" />
          </div>
          <div className="flex-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                {entry.previous_status ? `${entry.previous_status} → ` : ''}
                <span className="text-[#142B4A]">{entry.new_status}</span>
              </p>
              <span className="text-xs text-slate-500">{formatDateTime(entry.updated_at)}</span>
            </div>
            {entry.remarks && <p className="mt-1 text-sm text-slate-600">{entry.remarks}</p>}
            {entry.updated_by_name && (
              <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                Updated by {entry.updated_by_name}
                {entry.updated_by_role ? ` (${entry.updated_by_role.replace('_', ' ')})` : ''}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

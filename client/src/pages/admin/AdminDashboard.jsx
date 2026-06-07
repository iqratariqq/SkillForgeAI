import { useState } from 'react';
import {
  Users, Building2, ClipboardList, FileCheck,
  Clock, CheckCircle, XCircle, ChevronRight, AlertCircle,
} from 'lucide-react';
import { useAdminStats, useAdminCompanies, useApproveCompany, useRejectCompany } from '../../hooks/useAdmin.js';
import { useGlobalToast } from '../../context/ToastContext.jsx';
import LoadingSpinner, { SkeletonCard } from '../../components/LoadingSpinner';

const StatCard = ({ icon: Icon, label, value, color = 'indigo' }) => {
  const colors = {
    indigo: 'text-indigo-400  bg-indigo-500/10  border-indigo-500/20',
    violet: 'text-violet-400  bg-violet-500/10  border-violet-500/20',
    green:  'text-success-text bg-success-bg    border-success-border/40',
    yellow: 'text-warning-text bg-warning-bg    border-warning-border/40',
  };
  return (
    <div className="card-accent p-5 flex items-center gap-4 animate-enter">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-text-primary leading-none">{value ?? '—'}</p>
        <p className="text-xs text-text-secondary mt-1">{label}</p>
      </div>
    </div>
  );
};

export default function AdminDashboard() {
  const toast = useGlobalToast();
  const [rejectingId,  setRejectingId]  = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: statsData, isLoading: statsLoading } = useAdminStats();
  const { data: companiesData, isLoading: companiesLoading } = useAdminCompanies('pending');

  const approveMutation = useApproveCompany({
    onSuccess: () => toast.success('Company approved and notified.'),
    onError:   (err) => toast.error(err.response?.data?.error || 'Approval failed.'),
  });

  const rejectMutation = useRejectCompany({
    onSuccess: () => {
      toast.success('Company rejected.');
      setRejectingId(null);
      setRejectReason('');
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Rejection failed.'),
  });

  const s       = statsData;
  const pending = companiesData?.companies || [];

  return (
    <div className="page-container">
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Platform overview and company approval management</p>
        </div>
        {pending.length > 0 && (
          <span className="badge badge-yellow">
            <Clock className="w-3 h-3" /> {pending.length} pending
          </span>
        )}
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} rows={1} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Users}         label="Students"    value={s?.students}            color="indigo" />
          <StatCard icon={Building2}     label="Companies"   value={s?.companies?.total}    color="violet" />
          <StatCard icon={ClipboardList} label="Tasks"       value={s?.tasks}               color="green"  />
          <StatCard icon={FileCheck}     label="Submissions" value={s?.submissions}          color="yellow" />
        </div>
      )}

      {/* Company status row */}
      {s?.companies && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Pending',  value: s.companies.pending,  cls: 'bg-warning-bg  border-warning-border/40  text-warning-text'  },
            { label: 'Approved', value: s.companies.approved, cls: 'bg-success-bg  border-success-border/40  text-success-text'  },
            { label: 'Rejected', value: s.companies.rejected, cls: 'bg-danger-bg   border-danger-border/40   text-danger-text'   },
          ].map(({ label, value, cls }) => (
            <div key={label} className={`rounded-lg border p-4 text-center animate-enter ${cls}`}>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs opacity-80 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Pending approvals */}
      <div className="card">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
            <Clock className="w-4 h-4 text-warning-text" /> Pending Approvals
          </h2>
          {pending.length > 0 && <span className="badge badge-yellow">{pending.length}</span>}
        </div>
        <p className="text-xs text-text-secondary mb-5">Review and approve or reject company registrations</p>

        {companiesLoading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <SkeletonCard key={i} rows={2} />)}</div>
        ) : pending.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle className="w-10 h-10 text-success-text mx-auto mb-3 opacity-60" />
            <p className="text-sm font-medium text-text-primary">All caught up</p>
            <p className="text-xs text-text-secondary mt-1">No pending company registrations.</p>
          </div>
        ) : (
          <div>
            {pending.map(company => (
              rejectingId === company._id ? (
                /* Reject inline form */
                <div key={company._id} className="py-4 border-b border-surface-3 last:border-0 animate-fade-in">
                  <p className="text-sm font-medium text-text-primary mb-3">
                    Rejecting: <span className="text-text-secondary">{company.email}</span>
                  </p>
                  <textarea
                    className="input-field resize-none mb-3 text-sm" rows={3}
                    placeholder="Provide a rejection reason (required, max 500 chars)"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    maxLength={500}
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setRejectingId(null); setRejectReason(''); }}
                      className="btn btn-secondary btn-sm">Cancel</button>
                    <button
                      onClick={() => {
                        if (!rejectReason.trim()) { toast.error('Rejection reason is required.'); return; }
                        rejectMutation.mutate({ id: company._id, reason: rejectReason.trim() });
                      }}
                      disabled={rejectMutation.isPending || !rejectReason.trim()}
                      className="btn btn-danger btn-sm">
                      {rejectMutation.isPending ? <LoadingSpinner size="sm" /> : 'Confirm Reject'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Company row */
                <div key={company._id}
                  className="flex items-start justify-between gap-4 flex-wrap py-4
                             border-b border-surface-3 last:border-0 animate-enter">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary text-sm">{company.email}</p>
                    {company.profile?.name && (
                      <p className="text-xs text-text-secondary mt-0.5">
                        {company.profile.name}
                        {company.profile.industry && <span className="text-text-muted"> · {company.profile.industry}</span>}
                      </p>
                    )}
                    {company.profile?.description && (
                      <p className="text-xs text-text-muted mt-1 line-clamp-2 max-w-md">
                        {company.profile.description}
                      </p>
                    )}
                    <p className="text-xs text-text-muted mt-1">
                      Registered {new Date(company.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => { setRejectingId(company._id); setRejectReason(''); }}
                      disabled={approveMutation.isPending} className="btn btn-danger btn-sm">
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button onClick={() => approveMutation.mutate(company._id)}
                      disabled={approveMutation.isPending} className="btn btn-primary btn-sm">
                      {approveMutation.isPending ? <LoadingSpinner size="sm" /> : <><CheckCircle className="w-3.5 h-3.5" />Approve</>}
                    </button>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

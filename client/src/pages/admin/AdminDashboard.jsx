import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const AdminDashboard = () => {
  const queryClient = useQueryClient();
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats').then((r) => r.data),
  });

  const { data: companiesData, isLoading: companiesLoading } = useQuery({
    queryKey: ['admin-companies-pending'],
    queryFn: () => api.get('/admin/companies?status=pending').then((r) => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => api.patch(`/admin/companies/${id}/approve`),
    onSuccess: () => {
      setActionSuccess('Company approved.');
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin-companies-pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => {
      setActionError(err.response?.data?.error || 'Failed to approve company.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => api.patch(`/admin/companies/${id}/reject`, { reason }),
    onSuccess: () => {
      setActionSuccess('Company rejected.');
      setActionError('');
      setRejectingId(null);
      setRejectReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-companies-pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => {
      setActionError(err.response?.data?.error || 'Failed to reject company.');
    },
  });

  const stats = statsData;
  const pendingCompanies = companiesData?.companies || [];
  const isLoading = statsLoading || companiesLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading admin dashboard..." />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Platform overview and company approval management</p>
      </div>

      {actionError && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-6">
          <p className="text-sm text-red-700">{actionError}</p>
        </div>
      )}
      {actionSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-6">
          <p className="text-sm text-green-700">{actionSuccess}</p>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.students}</p>
            <p className="text-sm text-gray-500 mt-1">Students</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.companies?.total || 0}</p>
            <p className="text-sm text-gray-500 mt-1">Companies</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.tasks}</p>
            <p className="text-sm text-gray-500 mt-1">Tasks</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-sky-600">{stats.submissions}</p>
            <p className="text-sm text-gray-500 mt-1">Submissions</p>
          </div>
        </div>
      )}

      {/* Company Status Breakdown */}
      {stats?.companies && (
        <div className="grid grid-cols-3 gap-4 mb-10">
          <div className="card text-center border-amber-200">
            <p className="text-2xl font-bold text-amber-500">{stats.companies.pending}</p>
            <p className="text-sm text-gray-500 mt-1">Pending</p>
          </div>
          <div className="card text-center border-green-200">
            <p className="text-2xl font-bold text-green-500">{stats.companies.approved}</p>
            <p className="text-sm text-gray-500 mt-1">Approved</p>
          </div>
          <div className="card text-center border-red-200">
            <p className="text-2xl font-bold text-red-500">{stats.companies.rejected}</p>
            <p className="text-sm text-gray-500 mt-1">Rejected</p>
          </div>
        </div>
      )}

      {/* Pending Company Approvals */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Pending Approvals{' '}
          {pendingCompanies.length > 0 && (
            <span className="badge badge-yellow ml-2">{pendingCompanies.length}</span>
          )}
        </h2>

        {pendingCompanies.length === 0 ? (
          <div className="card text-center py-10 text-gray-400">
            <p>No pending company registrations. 🎉</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingCompanies.map((company) => (
              <div key={company._id} className="card space-y-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="font-medium text-gray-900">{company.email}</p>
                    {company.profile?.name && (
                      <p className="text-sm text-gray-600 mt-0.5">
                        {company.profile.name}
                        {company.profile.industry && ` · ${company.profile.industry}`}
                      </p>
                    )}
                    {company.profile?.description && (
                      <p className="text-sm text-gray-500 mt-1 max-w-xl">{company.profile.description}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      Registered {new Date(company.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {rejectingId !== company._id ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setRejectingId(company._id);
                          setActionSuccess('');
                          setActionError('');
                        }}
                        className="btn-danger text-sm"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => {
                          approveMutation.mutate(company._id);
                          setActionSuccess('');
                          setActionError('');
                        }}
                        disabled={approveMutation.isPending}
                        className="btn-primary text-sm"
                      >
                        {approveMutation.isPending ? <LoadingSpinner size="sm" /> : 'Approve'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 flex-col sm:flex-row w-full sm:w-auto">
                      <textarea
                        className="input-field resize-none text-sm"
                        rows={2}
                        placeholder="Rejection reason (required)"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        maxLength={500}
                        style={{ minWidth: '280px' }}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="btn-secondary text-sm"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            if (!rejectReason.trim()) {
                              setActionError('Rejection reason is required.');
                              return;
                            }
                            rejectMutation.mutate({ id: company._id, reason: rejectReason.trim() });
                          }}
                          disabled={rejectMutation.isPending || !rejectReason.trim()}
                          className="btn-danger text-sm"
                        >
                          {rejectMutation.isPending ? <LoadingSpinner size="sm" /> : 'Confirm Reject'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminDashboard;

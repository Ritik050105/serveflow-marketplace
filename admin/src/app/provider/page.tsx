'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  Hourglass,
  MapPin,
  Play,
  RefreshCw,
  Star,
  User as UserIcon,
  X,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { apiRequest, ApiError, setAuthSession, getStoredToken } from '@/lib/api';
import type { BookingItem, ProviderStatus, User } from '@/lib/types';

export default function ProviderWorkbenchPage() {
  const [tab, setTab] = useState<'incoming' | 'assigned'>('incoming');
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>('APPROVED');
  const [incoming, setIncoming] = useState<BookingItem[]>([]);
  const [assigned, setAssigned] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, jobsRes] = await Promise.all([
        apiRequest<{ user: User }>('/auth/me'),
        apiRequest<{
          providerStatus: ProviderStatus;
          incoming: BookingItem[];
          assigned: BookingItem[];
        }>('/bookings/my'),
      ]);
      const token = getStoredToken();
      if (token) setAuthSession(token, meRes.user);
      setProviderStatus(jobsRes.providerStatus);
      setIncoming(jobsRes.incoming);
      setAssigned(jobsRes.assigned);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load provider jobs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function runAction(bookingId: string, action: 'accept' | 'start' | 'complete') {
    setBusyId(bookingId);
    setError('');
    try {
      await apiRequest(`/bookings/${bookingId}/${action}`, { method: 'PATCH' });
      const labels = {
        accept: 'Job accepted and added to My Schedule.',
        start: 'Job marked In Progress.',
        complete: 'Job marked Completed!',
      };
      setToast(labels[action]);
      if (action === 'accept') setTab('assigned');
      await loadJobs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update job.');
    } finally {
      setBusyId(null);
    }
  }

  const activeJobs = assigned.filter((j) => ['ACCEPTED', 'IN_PROGRESS'].includes(j.status)).length;
  const completedJobs = assigned.filter((j) => j.status === 'COMPLETED').length;
  const list = tab === 'incoming' ? incoming : assigned;

  return (
    <PortalShell requireAuth allowedRoles={['PROVIDER']}>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Provider Workbench</h1>
          <p className="text-xs text-slate-500">
            Accept available requests, manage your time slots, and complete scheduled jobs
          </p>
        </div>
        <button
          onClick={loadJobs}
          disabled={loading}
          className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div className="animate-fade-up mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
            {toast}
          </span>
          <button onClick={() => setToast('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {providerStatus !== 'APPROVED' ? (
        <div className="material-card animate-fade-up mx-auto max-w-lg rounded-2xl p-8 text-center">
          {providerStatus === 'PENDING' ? (
            <Hourglass className="mx-auto h-10 w-10 text-amber-500" />
          ) : (
            <Ban className="mx-auto h-10 w-10 text-rose-500" />
          )}
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {providerStatus === 'PENDING'
              ? 'Provider Verification Pending'
              : 'Provider Account Suspended'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {providerStatus === 'PENDING'
              ? 'An administrator must approve your account before you can accept customer bookings.'
              : 'Your provider account is currently suspended. Contact an administrator.'}
          </p>
          <button
            onClick={loadJobs}
            className="btn-press mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Check Approval Status
          </button>
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="material-card rounded-2xl p-4">
              <p className="text-xs text-slate-500">Available Requests</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {incoming.length}
              </p>
            </div>
            <div className="material-card rounded-2xl p-4">
              <p className="text-xs text-slate-500">Active Scheduled</p>
              <p className="mt-1 text-2xl font-bold text-teal-700 tabular-nums">{activeJobs}</p>
            </div>
            <div className="material-card rounded-2xl p-4">
              <p className="text-xs text-slate-500">Completed Jobs</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
                {completedJobs}
              </p>
            </div>
          </div>

          <div className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setTab('incoming')}
              className={`btn-press rounded-lg px-4 py-2 text-xs font-semibold ${
                tab === 'incoming' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Incoming Requests ({incoming.length})
            </button>
            <button
              onClick={() => setTab('assigned')}
              className={`btn-press rounded-lg px-4 py-2 text-xs font-semibold ${
                tab === 'assigned' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Schedule ({assigned.length})
            </button>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-48 rounded-2xl border border-slate-200" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="material-card rounded-2xl p-12 text-center">
              <p className="text-sm font-semibold text-slate-800">
                {tab === 'incoming' ? 'No open requests right now' : 'No assigned jobs yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {tab === 'incoming'
                  ? 'New customer bookings will appear here automatically.'
                  : 'Accept an incoming request to add it to your schedule.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {list.map((job, idx) => (
                <div
                  key={job.id}
                  style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                  className="material-card animate-fade-up flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold text-teal-700">
                          {job.service.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{job.service.name}</h3>
                      </div>
                      <BookingStatusBadge status={job.status} />
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      <p className="flex items-center gap-2 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {job.scheduledDate} · {job.timeSlot}
                      </p>
                      <p className="flex items-center gap-2">
                        <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                        Customer: {job.customer.name}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.address}
                      </p>
                    </div>

                    {job.notes && (
                      <p className="mt-2.5 text-xs italic text-slate-500">Note: "{job.notes}"</p>
                    )}

                    {job.review && (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {job.review.rating}/5
                        </span>{' '}
                        <span className="text-amber-900/90">"{job.review.comment}"</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      ${job.totalPrice}
                    </span>

                    {job.status === 'PENDING' && (
                      <button
                        disabled={busyId === job.id}
                        onClick={() => runAction(job.id, 'accept')}
                        className="btn-press rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                      >
                        {busyId === job.id ? 'Accepting...' : 'Accept Request'}
                      </button>
                    )}
                    {job.status === 'ACCEPTED' && (
                      <button
                        disabled={busyId === job.id}
                        onClick={() => runAction(job.id, 'start')}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5 text-teal-400" />
                        {busyId === job.id ? 'Starting...' : 'Start Service'}
                      </button>
                    )}
                    {job.status === 'IN_PROGRESS' && (
                      <button
                        disabled={busyId === job.id}
                        onClick={() => runAction(job.id, 'complete')}
                        className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyId === job.id ? 'Completing...' : 'Mark Completed'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </PortalShell>
  );
}

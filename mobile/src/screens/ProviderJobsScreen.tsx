import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import type { BookingItem, ProviderStatus, User } from '../lib/types';
import { StatusPill } from '../components/StatusPill';
import { COLORS } from '../theme/tokens';

export function ProviderJobsScreen({
  user,
  token,
  onUserUpdated,
}: {
  user: User;
  token: string;
  onUserUpdated: (user: User) => void;
}) {
  const [tab, setTab] = useState<'incoming' | 'assigned'>('incoming');
  const [incoming, setIncoming] = useState<BookingItem[]>([]);
  const [assigned, setAssigned] = useState<BookingItem[]>([]);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>(user.providerStatus);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadJobs = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [meRes, jobsRes] = await Promise.all([
          apiFetch<{ user: User }>('/auth/me', { token }),
          apiFetch<{
            providerStatus: ProviderStatus;
            incoming: BookingItem[];
            assigned: BookingItem[];
          }>('/bookings/my', { token }),
        ]);
        onUserUpdated(meRes.user);
        setProviderStatus(jobsRes.providerStatus);
        setIncoming(jobsRes.incoming);
        setAssigned(jobsRes.assigned);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load provider jobs.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, onUserUpdated],
  );

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function runAction(bookingId: string, action: 'accept' | 'start' | 'complete') {
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}/${action}`, {
        method: 'PATCH',
        token,
      });
      await loadJobs();
      if (action === 'accept') {
        setTab('assigned');
      }
    } catch (err) {
      Alert.alert(
        'Action Blocked',
        err instanceof ApiError ? err.message : 'Failed to update job status.',
      );
    } finally {
      setBusyId(null);
    }
  }

  if (providerStatus !== 'APPROVED') {
    return (
      <View style={styles.blockedWrap}>
        <View style={styles.blockedCard}>
          <Ionicons
            name={providerStatus === 'PENDING' ? 'hourglass-outline' : 'ban-outline'}
            size={42}
            color={providerStatus === 'PENDING' ? COLORS.warningText : COLORS.dangerText}
          />
          <Text style={styles.blockedTitle}>
            {providerStatus === 'PENDING'
              ? 'Account Pending Approval'
              : 'Account Suspended'}
          </Text>
          <Text style={styles.blockedDesc}>
            {providerStatus === 'PENDING'
              ? 'An administrator must approve your provider profile before you can view or accept jobs.'
              : 'Your provider account is currently suspended. Please contact support or an admin.'}
          </Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => loadJobs()}>
            <Text style={styles.refreshBtnText}>Check Approval Status</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const listData = tab === 'incoming' ? incoming : assigned;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Provider Workbench</Text>
        <Text style={styles.subtitle}>Accept incoming requests and manage scheduled jobs</Text>

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'incoming' && styles.segBtnActive]}
            onPress={() => setTab('incoming')}
          >
            <Text style={[styles.segText, tab === 'incoming' && styles.segTextActive]}>
              Incoming ({incoming.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'assigned' && styles.segBtnActive]}
            onPress={() => setTab('assigned')}
          >
            <Text style={[styles.segText, tab === 'assigned' && styles.segTextActive]}>
              My Jobs ({assigned.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading && !refreshing ? (
        <View style={styles.skeletonWrap}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.skeleton} />
          ))}
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadJobs(true)}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="briefcase-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>
                {tab === 'incoming' ? 'No incoming requests' : 'No assigned jobs yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {tab === 'incoming'
                  ? 'New customer requests will appear here as soon as they are booked.'
                  : 'Accept an incoming job to see it in your schedule.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceName}>{item.service.name}</Text>
                  <Text style={styles.category}>
                    {item.service.category} · ${item.totalPrice} · {item.service.durationMinutes} min
                  </Text>
                </View>
                <StatusPill status={item.status} />
              </View>

              <View style={styles.metaRow}>
                <Ionicons name="calendar-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>
                  {item.scheduledDate} · {item.timeSlot}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="person-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>Customer: {item.customer.name}</Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>{item.address}</Text>
              </View>
              {item.notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesText}>Note: {item.notes}</Text>
                </View>
              ) : null}

              {item.review ? (
                <View style={styles.reviewBox}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={styles.reviewText}>
                    {item.review.rating}/5 — "{item.review.comment}"
                  </Text>
                </View>
              ) : null}

              {item.status === 'PENDING' && (
                <TouchableOpacity
                  style={styles.primaryAction}
                  disabled={busyId === item.id}
                  onPress={() => runAction(item.id, 'accept')}
                >
                  {busyId === item.id ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionText}>Accept Job</Text>
                  )}
                </TouchableOpacity>
              )}

              {item.status === 'ACCEPTED' && (
                <TouchableOpacity
                  style={[styles.primaryAction, { backgroundColor: '#0284C7' }]}
                  disabled={busyId === item.id}
                  onPress={() => runAction(item.id, 'start')}
                >
                  {busyId === item.id ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionText}>Start Job (In Progress)</Text>
                  )}
                </TouchableOpacity>
              )}

              {item.status === 'IN_PROGRESS' && (
                <TouchableOpacity
                  style={[styles.primaryAction, { backgroundColor: '#059669' }]}
                  disabled={busyId === item.id}
                  onPress={() => runAction(item.id, 'complete')}
                >
                  {busyId === item.id ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionText}>Mark Completed</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    marginTop: 12,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.surface,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.primary,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerBg,
    margin: 16,
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 13,
  },
  skeletonWrap: {
    padding: 16,
    gap: 12,
  },
  skeleton: {
    height: 160,
    borderRadius: 18,
    backgroundColor: '#E2E8F0',
  },
  list: {
    padding: 16,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  category: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  notesBox: {
    marginTop: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reviewBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    padding: 10,
    borderRadius: 10,
  },
  reviewText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
  },
  primaryAction: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  blockedWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: COLORS.background,
  },
  blockedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  blockedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  blockedDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  refreshBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

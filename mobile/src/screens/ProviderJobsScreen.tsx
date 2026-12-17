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
import { COLORS, formatDuration } from '../theme/tokens';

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
        setError(err instanceof ApiError ? err.message : 'Unable to load jobs.');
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
        'Unable to update job',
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
            size={36}
            color={providerStatus === 'PENDING' ? COLORS.warningText : COLORS.dangerText}
          />
          <Text style={styles.blockedTitle}>
            {providerStatus === 'PENDING'
              ? 'Verification in progress'
              : 'Account suspended'}
          </Text>
          <Text style={styles.blockedDesc}>
            {providerStatus === 'PENDING'
              ? 'An operations admin must verify your profile before you can accept customer requests.'
              : 'Your provider access is currently paused. Contact operations for assistance.'}
          </Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => loadJobs()}>
            <Text style={styles.refreshBtnText}>Refresh status</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const activeCount = assigned.filter((j) =>
    ['ACCEPTED', 'IN_PROGRESS'].includes(j.status),
  ).length;
  const completedCount = assigned.filter((j) => j.status === 'COMPLETED').length;
  const listData = tab === 'incoming' ? incoming : assigned;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Pro Dispatch</Text>
        <Text style={styles.subtitle}>Accept open requests and update active job stages</Text>

        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{incoming.length}</Text>
            <Text style={styles.statLabel}>Open</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{activeCount}</Text>
            <Text style={styles.statLabel}>Scheduled</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{completedCount}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
        </View>

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'incoming' && styles.segBtnActive]}
            onPress={() => setTab('incoming')}
          >
            <Text style={[styles.segText, tab === 'incoming' && styles.segTextActive]}>
              Available ({incoming.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'assigned' && styles.segBtnActive]}
            onPress={() => setTab('assigned')}
          >
            <Text style={[styles.segText, tab === 'assigned' && styles.segTextActive]}>
              My Schedule ({assigned.length})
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
              tintColor={COLORS.obsidian}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="briefcase-outline" size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>
                {tab === 'incoming' ? 'No open requests right now' : 'Your schedule is clear'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {tab === 'incoming'
                  ? 'New customer requests will appear here automatically.'
                  : 'Accept an available request to add it to your schedule.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceName}>{item.service.name}</Text>
                  <Text style={styles.category}>
                    {item.service.category} · ${item.totalPrice} ·{' '}
                    {formatDuration(item.service.durationMinutes)}
                  </Text>
                </View>
                <StatusPill status={item.status} />
              </View>

              <View style={styles.detailBox}>
                <View style={styles.metaRow}>
                  <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>
                    {item.scheduledDate} · {item.timeSlot}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="person-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.customer.name}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.address}</Text>
                </View>
              </View>

              {item.notes ? (
                <Text style={styles.notesText}>Note: {item.notes}</Text>
              ) : null}

              {item.review ? (
                <View style={styles.reviewBox}>
                  <Ionicons name="star" size={13} color="#D97706" />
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
                    <Text style={styles.actionText}>Accept Request</Text>
                  )}
                </TouchableOpacity>
              )}

              {item.status === 'ACCEPTED' && (
                <TouchableOpacity
                  style={[styles.primaryAction, { backgroundColor: COLORS.primary }]}
                  disabled={busyId === item.id}
                  onPress={() => runAction(item.id, 'start')}
                >
                  {busyId === item.id ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionText}>Start Service</Text>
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
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    marginTop: 12,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 3,
    marginTop: 12,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.textPrimary,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerBg,
    margin: 16,
    padding: 12,
    borderRadius: 10,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 12,
  },
  skeletonWrap: {
    padding: 16,
    gap: 12,
  },
  skeleton: {
    height: 155,
    borderRadius: 16,
    backgroundColor: '#EAE8E2',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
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
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  category: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  detailBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    padding: 10,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
    fontStyle: 'italic',
  },
  reviewBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.warningBg,
    padding: 9,
    borderRadius: 9,
  },
  reviewText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
  },
  primaryAction: {
    marginTop: 12,
    backgroundColor: COLORS.obsidian,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 15,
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
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  blockedTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  blockedDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
  refreshBtn: {
    marginTop: 18,
    backgroundColor: COLORS.obsidian,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
});

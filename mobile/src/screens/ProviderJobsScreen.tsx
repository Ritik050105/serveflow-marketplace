import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import { formatSlotLabel, slotsOverlap } from '../lib/slots';
import type { BookingItem, ProviderStatus, User } from '../lib/types';
import { SkeletonBox } from '../components/SkeletonBox';
import { StatusPill } from '../components/StatusPill';
import { COLORS, formatDuration } from '../theme/tokens';

type ScheduleFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';
type JobSort = 'soonest' | 'payout';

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

  // Search, category, status, and sort filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('ALL');
  const [sortBy, setSortBy] = useState<JobSort>('soonest');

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

  const categories = useMemo(() => {
    const set = new Set<string>();
    [...incoming, ...assigned].forEach((j) => set.add(j.service.category));
    return Array.from(set).sort();
  }, [incoming, assigned]);

  const activeScheduleJobs = useMemo(
    () => assigned.filter((j) => j.status === 'ACCEPTED' || j.status === 'IN_PROGRESS'),
    [assigned],
  );

  const hasOverlapWithSchedule = useCallback(
    (job: BookingItem) =>
      activeScheduleJobs.some(
        (accepted) =>
          accepted.scheduledDate === job.scheduledDate &&
          slotsOverlap(accepted.timeSlot, job.timeSlot),
      ),
    [activeScheduleJobs],
  );

  const filteredList = useMemo(() => {
    let list = tab === 'incoming' ? incoming : assigned;

    if (tab === 'assigned' && scheduleFilter !== 'ALL') {
      if (scheduleFilter === 'ACTIVE') {
        list = list.filter((j) => j.status === 'ACCEPTED' || j.status === 'IN_PROGRESS');
      } else {
        list = list.filter((j) => j.status === 'COMPLETED');
      }
    }

    if (selectedCategory !== 'ALL') {
      list = list.filter((j) => j.service.category === selectedCategory);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (j) =>
          j.service.name.toLowerCase().includes(q) ||
          j.customer.name.toLowerCase().includes(q) ||
          j.address.toLowerCase().includes(q) ||
          (j.notes?.toLowerCase().includes(q) ?? false),
      );
    }

    const sorted = [...list];
    if (sortBy === 'payout') {
      sorted.sort((a, b) => b.totalPrice - a.totalPrice);
    } else {
      sorted.sort((a, b) =>
        `${a.scheduledDate} ${a.timeSlot}`.localeCompare(`${b.scheduledDate} ${b.timeSlot}`),
      );
    }
    return sorted;
  }, [tab, incoming, assigned, scheduleFilter, selectedCategory, searchQuery, sortBy]);

  function callCustomer(phone: string) {
    Linking.openURL(`tel:${phone}`).catch(() => {});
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

  const activeCount = activeScheduleJobs.length;
  const completedCount = assigned.filter((j) => j.status === 'COMPLETED').length;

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

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search service, customer, or address..."
            placeholderTextColor={COLORS.textMuted}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {['ALL', ...categories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {cat === 'ALL' ? 'All Trades' : cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.controlsRow}>
          {tab === 'assigned' ? (
            <View style={styles.statusFilterGroup}>
              {([
                { key: 'ALL', label: 'All' },
                { key: 'ACTIVE', label: 'Active' },
                { key: 'COMPLETED', label: 'Completed' },
              ] as const).map((st) => (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => setScheduleFilter(st.key)}
                  style={[styles.miniPill, scheduleFilter === st.key && styles.miniPillActive]}
                >
                  <Text
                    style={[
                      styles.miniPillText,
                      scheduleFilter === st.key && styles.miniPillTextActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View />
          )}

          <TouchableOpacity
            style={styles.sortToggle}
            onPress={() => setSortBy((prev) => (prev === 'soonest' ? 'payout' : 'soonest'))}
          >
            <Ionicons name="swap-vertical" size={13} color={COLORS.primary} />
            <Text style={styles.sortToggleText}>
              {sortBy === 'soonest' ? 'Soonest' : 'Highest Payout'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadJobs()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading && !refreshing ? (
        <View style={styles.skeletonWrap}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonRow}>
                <SkeletonBox width="60%" height={16} borderRadius={6} />
                <SkeletonBox width={72} height={22} borderRadius={8} />
              </View>
              <SkeletonBox width="45%" height={12} borderRadius={6} />
              <SkeletonBox width="100%" height={68} borderRadius={10} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={filteredList}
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
                {tab === 'incoming' ? 'No open requests matching filters' : 'No matching jobs'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {tab === 'incoming'
                  ? 'New customer requests will appear here automatically.'
                  : 'Accept an available request or clear your filters.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const overlaps = tab === 'incoming' && hasOverlapWithSchedule(item);
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.serviceName}>{item.service.name}</Text>
                    <Text style={styles.category}>
                      {item.service.category} · ${item.totalPrice} ·{' '}
                      {formatDuration(item.service.durationMinutes)}
                    </Text>
                  </View>
                  <StatusPill status={item.status} />
                </View>

                {overlaps && (
                  <View style={styles.overlapBadge}>
                    <Ionicons name="warning-outline" size={13} color={COLORS.warningText} />
                    <Text style={styles.overlapBadgeText}>Overlaps your schedule</Text>
                  </View>
                )}

                <View style={styles.detailBox}>
                  <View style={styles.metaRow}>
                    <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>
                      {item.scheduledDate} · {formatSlotLabel(item.timeSlot)}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="person-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>{item.customer.name}</Text>
                  </View>
                  {tab === 'assigned' && item.customer.phone ? (
                    <TouchableOpacity
                      style={styles.phoneRow}
                      onPress={() => callCustomer(item.customer.phone!)}
                    >
                      <Ionicons name="call-outline" size={13} color={COLORS.primary} />
                      <Text style={styles.phoneText}>{item.customer.phone}</Text>
                    </TouchableOpacity>
                  ) : null}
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
                    <Ionicons name="star" size={13} color={COLORS.amber} />
                    <Text style={styles.reviewText}>
                      {item.review.rating}/5 — "{item.review.comment}"
                    </Text>
                  </View>
                ) : null}

                {item.status === 'PENDING' && (
                  <TouchableOpacity
                    style={[styles.primaryAction, overlaps && styles.primaryActionMuted]}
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
            );
          }}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 20,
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
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 9,
    marginTop: 10,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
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
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    padding: 3,
    marginTop: 10,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 7,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 7,
    marginTop: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  filterRow: {
    paddingTop: 8,
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterChipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  statusFilterGroup: {
    flexDirection: 'row',
    gap: 5,
    flexShrink: 1,
  },
  miniPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
  },
  miniPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  miniPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  miniPillTextActive: {
    color: COLORS.primary,
  },
  sortToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  sortToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    margin: 16,
    padding: 12,
    borderRadius: 10,
  },
  errorText: {
    flex: 1,
    color: COLORS.dangerText,
    fontSize: 12,
  },
  retryText: {
    color: COLORS.obsidian,
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 12,
  },
  skeletonWrap: {
    padding: 16,
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  list: {
    padding: 16,
    paddingBottom: 28,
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
    marginBottom: 8,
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
  overlapBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginBottom: 8,
  },
  overlapBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.warningText,
  },
  detailBox: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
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
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginVertical: 2,
  },
  phoneText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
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
  primaryActionMuted: {
    opacity: 0.85,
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

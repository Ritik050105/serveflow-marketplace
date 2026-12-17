import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import type { BookingItem, BookingStatus } from '../lib/types';
import { StatusPill } from '../components/StatusPill';
import { ReviewModal } from '../components/ReviewModal';
import { COLORS } from '../theme/tokens';

const LIFECYCLE_STEPS: Array<{ key: BookingStatus; label: string }> = [
  { key: 'PENDING', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'On Site' },
  { key: 'COMPLETED', label: 'Done' },
];

export function CustomerBookingsScreen({
  token,
  refreshTrigger,
}: {
  token: string;
  refreshTrigger: number;
}) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewBooking, setReviewBooking] = useState<BookingItem | null>(null);

  const loadBookings = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await apiFetch<{ bookings: BookingItem[] }>('/bookings/my', { token });
        setBookings(res.bookings);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load bookings.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadBookings();
  }, [loadBookings, refreshTrigger]);

  const filteredBookings = useMemo(() => {
    if (filter === 'ALL') return bookings;
    if (filter === 'ACTIVE') {
      return bookings.filter((b) =>
        ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status),
      );
    }
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  function confirmCancel(booking: BookingItem) {
    Alert.alert(
      'Cancel request',
      `Cancel ${booking.service.name} on ${booking.scheduledDate} (${booking.timeSlot})?`,
      [
        { text: 'Keep booking', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: async () => {
            setBusyId(booking.id);
            try {
              await apiFetch(`/bookings/${booking.id}/cancel`, {
                method: 'PATCH',
                token,
              });
              await loadBookings();
            } catch (err) {
              Alert.alert(
                'Cannot cancel',
                err instanceof ApiError ? err.message : 'Unable to cancel booking.',
              );
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Bookings</Text>
        <Text style={styles.subtitle}>Track service progress, manage requests, and rate pros</Text>
        <View style={styles.tabs}>
          {([
            { key: 'ALL', label: 'All' },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'COMPLETED', label: 'Completed' },
            { key: 'CANCELLED', label: 'Cancelled' },
          ] as const).map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.tab, filter === tab.key && styles.tabActive]}
            >
              <Text style={[styles.tabText, filter === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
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
          data={filteredBookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBookings(true)}
              tintColor={COLORS.obsidian}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.emptySubtitle}>
                Browse services in Explore to schedule a pro.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const stepIndex = LIFECYCLE_STEPS.findIndex((s) => s.key === item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>{item.service.name}</Text>
                    <Text style={styles.category}>
                      {item.service.category} · ${item.totalPrice}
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
                    <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>{item.address}</Text>
                  </View>
                  {item.provider && (
                    <View style={styles.metaRow}>
                      <Ionicons name="person-outline" size={14} color={COLORS.primary} />
                      <Text style={[styles.metaText, { color: COLORS.primary, fontWeight: '600' }]}>
                        Pro assigned: {item.provider.name}
                      </Text>
                    </View>
                  )}
                </View>

                {item.status !== 'CANCELLED' && (
                  <View style={styles.timeline}>
                    {LIFECYCLE_STEPS.map((step, idx) => {
                      const reached = stepIndex >= idx;
                      return (
                        <View key={step.key} style={styles.timelineStep}>
                          <View style={styles.nodeRow}>
                            <View
                              style={[
                                styles.node,
                                reached ? styles.nodeActive : styles.nodeIdle,
                              ]}
                            >
                              {reached && <View style={styles.nodeInner} />}
                            </View>
                            {idx < LIFECYCLE_STEPS.length - 1 && (
                              <View
                                style={[
                                  styles.connector,
                                  stepIndex > idx ? styles.connectorActive : styles.connectorIdle,
                                ]}
                              />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.timelineLabel,
                              reached && { color: COLORS.textPrimary, fontWeight: '600' },
                            ]}
                          >
                            {step.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {item.review ? (
                  <View style={styles.reviewBox}>
                    <View style={styles.reviewHeader}>
                      <Ionicons name="star" size={14} color="#D97706" />
                      <Text style={styles.reviewRating}>{item.review.rating}/5 Rated</Text>
                    </View>
                    <Text style={styles.reviewComment}>{item.review.comment}</Text>
                  </View>
                ) : null}

                {item.status === 'PENDING' && (
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => confirmCancel(item)}
                    disabled={busyId === item.id}
                  >
                    {busyId === item.id ? (
                      <ActivityIndicator size="small" color={COLORS.dangerText} />
                    ) : (
                      <Text style={styles.cancelText}>Cancel Request</Text>
                    )}
                  </TouchableOpacity>
                )}

                {item.status === 'COMPLETED' && !item.review && (
                  <TouchableOpacity
                    style={styles.reviewBtn}
                    onPress={() => setReviewBooking(item)}
                  >
                    <Ionicons name="star-outline" size={15} color="#FFFFFF" />
                    <Text style={styles.reviewBtnText}>Rate & Review</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      <ReviewModal
        booking={reviewBooking}
        token={token}
        onClose={() => setReviewBooking(null)}
        onSubmitted={() => {
          setReviewBooking(null);
          Alert.alert('Review submitted', 'Thank you for sharing your feedback.');
          loadBookings();
        }}
      />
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
  tabs: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 12,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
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
    height: 160,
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
  cardHeader: {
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
  timeline: {
    flexDirection: 'row',
    marginTop: 14,
  },
  timelineStep: {
    flex: 1,
  },
  nodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  node: {
    width: 14,
    height: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeActive: {
    backgroundColor: COLORS.primary,
  },
  nodeIdle: {
    backgroundColor: '#E4E4E7',
  },
  nodeInner: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  connector: {
    flex: 1,
    height: 2,
  },
  connectorActive: {
    backgroundColor: COLORS.primary,
  },
  connectorIdle: {
    backgroundColor: '#E4E4E7',
  },
  timelineLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 5,
  },
  reviewBox: {
    marginTop: 12,
    backgroundColor: COLORS.warningBg,
    borderRadius: 10,
    padding: 10,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewRating: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  reviewComment: {
    fontSize: 12,
    color: '#78350F',
    marginTop: 3,
  },
  cancelBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: COLORS.dangerBg,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.dangerText,
    fontSize: 12,
    fontWeight: '600',
  },
  reviewBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.obsidian,
    borderRadius: 10,
    paddingVertical: 11,
  },
  reviewBtnText: {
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
});

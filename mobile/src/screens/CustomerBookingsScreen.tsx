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

const LIFECYCLE_STEPS: BookingStatus[] = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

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
      'Cancel Booking',
      `Cancel "${booking.service.name}" on ${booking.scheduledDate} (${booking.timeSlot})?`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Cancel Booking',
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
                'Cannot Cancel',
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
        <Text style={styles.title}>My Bookings</Text>
        <Text style={styles.subtitle}>Track status, cancel pending requests, and leave reviews</Text>
        <View style={styles.tabs}>
          {(['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setFilter(tab)}
              style={[styles.tab, filter === tab && styles.tabActive]}
            >
              <Text style={[styles.tabText, filter === tab && styles.tabTextActive]}>{tab}</Text>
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
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.emptySubtitle}>
                Browse services on the Explore tab to schedule your first booking.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const stepIndex = LIFECYCLE_STEPS.indexOf(item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>{item.service.name}</Text>
                    <Text style={styles.category}>{item.service.category} · ${item.totalPrice}</Text>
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
                  <Ionicons name="location-outline" size={15} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.address}</Text>
                </View>
                {item.provider && (
                  <View style={styles.metaRow}>
                    <Ionicons name="person-circle-outline" size={15} color={COLORS.primary} />
                    <Text style={[styles.metaText, { color: COLORS.primary, fontWeight: '600' }]}>
                      Provider: {item.provider.name}
                    </Text>
                  </View>
                )}

                {item.status !== 'CANCELLED' && (
                  <View style={styles.progressRow}>
                    {LIFECYCLE_STEPS.map((step, idx) => {
                      const reached = stepIndex >= idx;
                      return (
                        <View key={step} style={styles.progressStep}>
                          <View
                            style={[
                              styles.progressBar,
                              reached ? styles.progressBarActive : styles.progressBarIdle,
                            ]}
                          />
                          <Text
                            style={[
                              styles.progressLabel,
                              reached && { color: COLORS.primary, fontWeight: '700' },
                            ]}
                          >
                            {step === 'IN_PROGRESS' ? 'Active' : step.slice(0, 1) + step.slice(1).toLowerCase()}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {item.review ? (
                  <View style={styles.reviewBox}>
                    <View style={styles.reviewHeader}>
                      <Ionicons name="star" size={15} color="#F59E0B" />
                      <Text style={styles.reviewRating}>{item.review.rating}/5 Your Review</Text>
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
                    <Ionicons name="star-outline" size={16} color="#FFFFFF" />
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
          Alert.alert('Thank you!', 'Your rating and review have been submitted.');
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
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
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
    height: 165,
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
  cardHeader: {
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
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
  },
  progressStep: {
    flex: 1,
  },
  progressBar: {
    height: 4,
    borderRadius: 999,
  },
  progressBarActive: {
    backgroundColor: COLORS.primary,
  },
  progressBarIdle: {
    backgroundColor: COLORS.border,
  },
  progressLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  reviewBox: {
    marginTop: 12,
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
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
    fontSize: 13,
    color: '#78350F',
    marginTop: 3,
  },
  cancelBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '700',
  },
  reviewBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 11,
  },
  reviewBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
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
});

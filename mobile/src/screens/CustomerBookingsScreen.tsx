import { showAlert } from '../lib/showAlert';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Pressable,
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
import { formatSlotLabel } from '../lib/slots';
import type { BookingItem, BookingStatus } from '../lib/types';
import { SkeletonBox } from '../components/SkeletonBox';
import { StatusPill } from '../components/StatusPill';
import { ReviewModal } from '../components/ReviewModal';
import { formatDuration, PALETTE_SPEC } from '../theme/tokens';

const LIFECYCLE_STEPS: Array<{ key: BookingStatus; label: string }> = [
  { key: 'PENDING', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'On Site' },
  { key: 'COMPLETED', label: 'Done' },
];

type FilterTab = 'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
type SortOption = 'newest' | 'soonest' | 'price';

function LifecycleTimeline({ status }: { status: BookingStatus }) {
  if (status === 'CANCELLED') return null;
  const stepIndex = LIFECYCLE_STEPS.findIndex((s) => s.key === status);

  return (
    <View style={styles.timeline}>
      {LIFECYCLE_STEPS.map((step, idx) => {
        const reached = stepIndex >= idx;
        return (
          <View key={step.key} style={styles.timelineStep}>
            <View style={styles.nodeRow}>
              <View style={[styles.node, reached ? styles.nodeActive : styles.nodeIdle]}>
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
                reached && { color: PALETTE_SPEC.text.primary, fontWeight: '600' },
              ]}
            >
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function CustomerBookingsScreen({
  token,
  refreshTrigger,
}: {
  token: string;
  refreshTrigger: number;
}) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewBooking, setReviewBooking] = useState<BookingItem | null>(null);
  const [detailBooking, setDetailBooking] = useState<BookingItem | null>(null);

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
    let list = bookings;
    if (filter === 'ACTIVE') {
      list = list.filter((b) => ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status));
    } else if (filter !== 'ALL') {
      list = list.filter((b) => b.status === filter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (b) =>
          b.service.name.toLowerCase().includes(q) ||
          b.service.category.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          (b.provider?.name.toLowerCase().includes(q) ?? false),
      );
    }

    const sorted = [...list];
    if (sortBy === 'soonest') {
      sorted.sort((a, b) =>
        `${a.scheduledDate} ${a.timeSlot}`.localeCompare(`${b.scheduledDate} ${b.timeSlot}`),
      );
    } else if (sortBy === 'price') {
      sorted.sort((a, b) => b.totalPrice - a.totalPrice);
    } else {
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    return sorted;
  }, [bookings, filter, searchQuery, sortBy]);

  function confirmCancel(booking: BookingItem) {
    showAlert(
      'Cancel request',
      `Cancel ${booking.service.name} on ${booking.scheduledDate} (${formatSlotLabel(booking.timeSlot)})?`,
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
              setDetailBooking(null);
              await loadBookings();
            } catch (err) {
              showAlert(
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

  function callPhone(phone: string) {
    Linking.openURL(`tel:${phone}`).catch(() => {});
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Bookings</Text>
        <Text style={styles.subtitle}>Track service progress, manage requests, and rate pros</Text>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color={PALETTE_SPEC.text.muted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search service, address, or pro..."
            placeholderTextColor={PALETTE_SPEC.text.muted}
          />
          {searchQuery ? (
            <TouchableOpacity activeOpacity={0.78} onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={PALETTE_SPEC.text.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {([
            { key: 'ALL', label: 'All' },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'COMPLETED', label: 'Completed' },
            { key: 'CANCELLED', label: 'Cancelled' },
          ] as const).map((tab) => (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.78}
              onPress={() => setFilter(tab.key)}
              style={[styles.tab, filter === tab.key && styles.tabActive]}
            >
              <Text style={[styles.tabText, filter === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.sortRow}>
          <Text style={styles.sortLabel}>Sort:</Text>
          {([
            { key: 'newest', label: 'Newest' },
            { key: 'soonest', label: 'Soonest' },
            { key: 'price', label: 'Price' },
          ] as const).map((opt) => (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.78}
              onPress={() => setSortBy(opt.key)}
              style={[styles.sortPill, sortBy === opt.key && styles.sortPillActive]}
            >
              <Text style={[styles.sortPillText, sortBy === opt.key && styles.sortPillTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity activeOpacity={0.78} onPress={() => loadBookings()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading && !refreshing ? (
        <View style={styles.skeletonWrap}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonRow}>
                <SkeletonBox width="58%" height={16} borderRadius={6} />
                <SkeletonBox width={74} height={22} borderRadius={8} />
              </View>
              <SkeletonBox width="38%" height={12} borderRadius={6} />
              <SkeletonBox width="100%" height={56} borderRadius={10} />
            </View>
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
              tintColor={PALETTE_SPEC.trust.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={36} color={PALETTE_SPEC.text.muted} />
              <Text style={styles.emptyTitle}>
                {searchQuery || filter !== 'ALL' ? 'No matching bookings' : 'No bookings yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery || filter !== 'ALL'
                  ? 'Try clearing your search or switching tabs.'
                  : 'Browse services in Explore to schedule a pro.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const showPhone =
              item.provider?.phone &&
              (item.status === 'ACCEPTED' || item.status === 'IN_PROGRESS');

            return (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => setDetailBooking(item)}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.serviceName}>{item.service.name}</Text>
                    <Text style={styles.category}>
                      {item.service.category} · ₹{item.totalPrice} ·{' '}
                      {formatDuration(item.service.durationMinutes)}
                    </Text>
                  </View>
                  <StatusPill status={item.status} />
                </View>

                <View style={styles.detailBox}>
                  <View style={styles.metaRow}>
                    <Ionicons name="time-outline" size={14} color={PALETTE_SPEC.text.secondary} />
                    <Text style={styles.metaText}>
                      {item.scheduledDate} · {formatSlotLabel(item.timeSlot)}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="location-outline" size={14} color={PALETTE_SPEC.text.secondary} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {item.address}
                    </Text>
                  </View>
                  {item.provider && (
                    <View style={styles.providerMetaWrap}>
                      <View style={styles.metaRow}>
                        <Ionicons name="person-outline" size={14} color={PALETTE_SPEC.trust.primary} />
                        <Text
                          style={[
                            styles.metaText,
                            { color: PALETTE_SPEC.trust.primary, fontWeight: '600' },
                          ]}
                        >
                          Pro: {item.provider.name}
                          {item.provider.specialty ? ` · ${item.provider.specialty}` : ''}
                          {item.provider.avgRating != null
                            ? ` · ★ ${item.provider.avgRating.toFixed(1)}`
                            : ''}
                        </Text>
                      </View>
                      {showPhone ? (
                        <TouchableOpacity
                          activeOpacity={0.78}
                          style={styles.phoneChip}
                          onPress={() => callPhone(item.provider!.phone!)}
                        >
                          <Ionicons name="call-outline" size={12} color={PALETTE_SPEC.trust.primary} />
                          <Text style={styles.phoneChipText}>{item.provider.phone}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  )}
                </View>

                <LifecycleTimeline status={item.status} />

                {item.review ? (
                  <View style={styles.reviewBox}>
                    <View style={styles.reviewHeader}>
                      <Ionicons name="star" size={14} color={PALETTE_SPEC.star} />
                      <Text style={styles.reviewRating}>{item.review.rating}/5 Rated</Text>
                    </View>
                    <Text style={styles.reviewComment} numberOfLines={2}>
                      {item.review.comment}
                    </Text>
                  </View>
                ) : null}

                {item.status === 'PENDING' && (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    style={styles.cancelBtn}
                    onPress={() => confirmCancel(item)}
                    disabled={busyId === item.id}
                  >
                    {busyId === item.id ? (
                      <ActivityIndicator size="small" color={PALETTE_SPEC.danger.text} />
                    ) : (
                      <Text style={styles.cancelText}>Cancel Request</Text>
                    )}
                  </TouchableOpacity>
                )}

                {item.status === 'COMPLETED' && !item.review && (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    style={styles.reviewBtn}
                    onPress={() => setReviewBooking(item)}
                  >
                    <Ionicons name="star-outline" size={15} color={PALETTE_SPEC.cta.text} />
                    <Text style={styles.reviewBtnText}>Rate & Review</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Booking Detail Modal */}
      <Modal
        visible={Boolean(detailBooking)}
        animationType="slide"
        transparent
        onRequestClose={() => setDetailBooking(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailBooking(null)} />
          {detailBooking ? (
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalCategory}>{detailBooking.service.category}</Text>
                  <Text style={styles.modalTitle}>{detailBooking.service.name}</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => setDetailBooking(null)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={20} color={PALETTE_SPEC.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalStatusRow}>
                  <StatusPill status={detailBooking.status} />
                  <Text style={styles.modalPrice}>₹{detailBooking.totalPrice}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Schedule & Duration</Text>
                  <Text style={styles.modalSectionValue}>
                    {detailBooking.scheduledDate} · {formatSlotLabel(detailBooking.timeSlot)}
                  </Text>
                  <Text style={styles.modalSectionSub}>
                    Estimated duration: {formatDuration(detailBooking.service.durationMinutes)}
                  </Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Service Address</Text>
                  <Text style={styles.modalSectionValue}>{detailBooking.address}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Notes for Provider</Text>
                  <Text style={styles.modalSectionValue}>
                    {detailBooking.notes?.trim() || 'No additional notes provided.'}
                  </Text>
                </View>

                {detailBooking.provider ? (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionLabel}>Assigned Provider</Text>
                    <Text style={styles.modalSectionValue}>{detailBooking.provider.name}</Text>
                    <Text style={styles.modalSectionSub}>
                      {detailBooking.provider.specialty || 'Verified Service Pro'}
                      {detailBooking.provider.avgRating != null
                        ? ` · ★ ${detailBooking.provider.avgRating.toFixed(1)}`
                        : ''}
                      {detailBooking.provider.completedJobs != null
                        ? ` · ${detailBooking.provider.completedJobs} jobs`
                        : ''}
                    </Text>
                    {detailBooking.provider.phone &&
                    (detailBooking.status === 'ACCEPTED' ||
                      detailBooking.status === 'IN_PROGRESS') ? (
                      <TouchableOpacity
                        activeOpacity={0.78}
                        style={[styles.phoneChip, { marginTop: 8 }]}
                        onPress={() => callPhone(detailBooking.provider!.phone!)}
                      >
                        <Ionicons name="call-outline" size={13} color={PALETTE_SPEC.trust.primary} />
                        <Text style={styles.phoneChipText}>
                          Call {detailBooking.provider.phone}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}

                {detailBooking.status !== 'CANCELLED' && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionLabel}>Progress</Text>
                    <LifecycleTimeline status={detailBooking.status} />
                  </View>
                )}

                {detailBooking.review ? (
                  <View style={[styles.reviewBox, { marginTop: 4 }]}>
                    <View style={styles.reviewHeader}>
                      <Ionicons name="star" size={14} color={PALETTE_SPEC.star} />
                      <Text style={styles.reviewRating}>
                        Your Rating: {detailBooking.review.rating}/5
                      </Text>
                    </View>
                    <Text style={styles.reviewComment}>{detailBooking.review.comment}</Text>
                  </View>
                ) : null}
              </ScrollView>

              {detailBooking.status === 'PENDING' && (
                <TouchableOpacity
                  activeOpacity={0.78}
                  style={styles.cancelBtn}
                  onPress={() => confirmCancel(detailBooking)}
                  disabled={busyId === detailBooking.id}
                >
                  {busyId === detailBooking.id ? (
                    <ActivityIndicator size="small" color={PALETTE_SPEC.danger.text} />
                  ) : (
                    <Text style={styles.cancelText}>Cancel Request</Text>
                  )}
                </TouchableOpacity>
              )}

              {detailBooking.status === 'COMPLETED' && !detailBooking.review && (
                <TouchableOpacity
                  activeOpacity={0.78}
                  style={styles.reviewBtn}
                  onPress={() => {
                    const target = detailBooking;
                    setDetailBooking(null);
                    setTimeout(() => setReviewBooking(target), 180);
                  }}
                >
                  <Ionicons name="star-outline" size={15} color={PALETTE_SPEC.cta.text} />
                  <Text style={styles.reviewBtnText}>Rate & Review</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}
        </View>
      </Modal>

      <ReviewModal
        booking={reviewBooking}
        token={token}
        onClose={() => setReviewBooking(null)}
        onSubmitted={() => {
          setReviewBooking(null);
          showAlert('Review submitted', 'Thank you for sharing your feedback.');
          loadBookings();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  header: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE_SPEC.border.subtle,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.input,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 8,
    marginTop: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: PALETTE_SPEC.text.primary,
    paddingVertical: 0,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    paddingRight: 8,
  },
  tab: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.surface,
  },
  tabActive: {
    backgroundColor: PALETTE_SPEC.trust.primary,
    borderColor: PALETTE_SPEC.trust.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  tabTextActive: {
    color: PALETTE_SPEC.text.inversePrimary,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
  },
  sortLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.muted,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.muted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sortPillActive: {
    backgroundColor: PALETTE_SPEC.trust.tint,
    borderColor: PALETTE_SPEC.trust.border,
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  sortPillTextActive: {
    color: PALETTE_SPEC.trust.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    margin: 16,
    padding: 12,
    borderRadius: 10,
  },
  errorText: {
    flex: 1,
    color: PALETTE_SPEC.danger.text,
    fontSize: 12,
  },
  retryText: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 12,
  },
  skeletonWrap: {
    padding: 16,
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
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
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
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
    color: PALETTE_SPEC.text.primary,
  },
  category: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 2,
  },
  detailBox: {
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderRadius: 10,
    padding: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    flex: 1,
  },
  providerMetaWrap: {
    gap: 6,
  },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: PALETTE_SPEC.trust.tint,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.trust.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  phoneChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.trust.primary,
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
    backgroundColor: PALETTE_SPEC.trust.primary,
  },
  nodeIdle: {
    backgroundColor: PALETTE_SPEC.border.subtle,
  },
  nodeInner: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.surface,
  },
  connector: {
    flex: 1,
    height: 2,
  },
  connectorActive: {
    backgroundColor: PALETTE_SPEC.trust.primary,
  },
  connectorIdle: {
    backgroundColor: PALETTE_SPEC.border.subtle,
  },
  timelineLabel: {
    fontSize: 10,
    color: PALETTE_SPEC.text.muted,
    marginTop: 5,
  },
  reviewBox: {
    marginTop: 12,
    backgroundColor: PALETTE_SPEC.status.PENDING.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.status.PENDING.border,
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
    color: PALETTE_SPEC.status.PENDING.text,
  },
  reviewComment: {
    fontSize: 12,
    color: PALETTE_SPEC.text.primary,
    marginTop: 3,
  },
  cancelBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: PALETTE_SPEC.danger.text,
    fontSize: 12,
    fontWeight: '700',
  },
  reviewBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PALETTE_SPEC.cta.primary,
    borderRadius: 10,
    paddingVertical: 11,
  },
  reviewBtnText: {
    color: PALETTE_SPEC.cta.text,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 13,
    color: PALETTE_SPEC.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 55, 82, 0.48)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
    maxHeight: '88%',
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.border.subtle,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  modalCategory: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.link,
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  modalStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  modalSection: {
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  modalSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: PALETTE_SPEC.text.muted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  modalSectionValue: {
    fontSize: 13,
    fontWeight: '600',
    color: PALETTE_SPEC.text.primary,
    lineHeight: 18,
  },
  modalSectionSub: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 3,
  },
});

import { showAlert } from '../lib/showAlert';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  type ImageSourcePropType,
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
import type { BookingItem, ServiceItem, ServiceReviewItem, User } from '../lib/types';
import { MobileBrandLogo } from '../components/BrandLogo';
import { SkeletonBox } from '../components/SkeletonBox';
import { BookingModal } from '../components/BookingModal';
import { formatDuration, getCategoryVisual, PALETTE_SPEC } from '../theme/tokens';

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'duration_asc';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'featured', label: 'Featured' },
  { key: 'price_asc', label: 'Price ↑' },
  { key: 'price_desc', label: 'Price ↓' },
  { key: 'rating_desc', label: 'Top Rated' },
  { key: 'duration_asc', label: 'Quickest' },
];

const ACTIVE_BOOKING_STATUSES = new Set(['PENDING', 'ACCEPTED', 'IN_PROGRESS']);

const SERVICE_NAME_IMAGE_SOURCES: Record<string, ImageSourcePropType> = {
  'AC Gas Refill & Leak Check': require('../../assets/images/cat-ac.jpg'),
  'Split AC Foam-Jet Service': require('../../assets/images/svc-ac-foam.jpg'),
  'Ceiling Fan & Light Fixture Setup': require('../../assets/images/svc-ceiling-fan.jpg'),
  'Switchboard & Socket Installation': require('../../assets/images/cat-electrical.jpg'),
  'Deep Home Cleaning (2 BHK)': require('../../assets/images/cat-cleaning.jpg'),
  'Sofa & Upholstery Shampooing': require('../../assets/images/svc-sofa-cleaning.jpg'),
  'Bathroom Drain Unclogging': require('../../assets/images/svc-drain-unclog.jpg'),
  'Tap, Sink & Pipe Leak Repair': require('../../assets/images/cat-plumbing.jpg'),
};

const CATEGORY_IMAGE_SOURCES: Record<string, ImageSourcePropType> = {
  'Home Cleaning': require('../../assets/images/cat-cleaning.jpg'),
  Cleaning: require('../../assets/images/cat-cleaning.jpg'),
  Plumbing: require('../../assets/images/cat-plumbing.jpg'),
  Electrician: require('../../assets/images/cat-electrical.jpg'),
  Electrical: require('../../assets/images/cat-electrical.jpg'),
  'AC Repair': require('../../assets/images/cat-ac.jpg'),
  Carpentry: require('../../assets/images/cat-carpentry.jpg'),
};

function getServiceImageSource(serviceName: string, category: string): ImageSourcePropType {
  return (
    SERVICE_NAME_IMAGE_SOURCES[serviceName] ??
    CATEGORY_IMAGE_SOURCES[category] ??
    require('../../assets/images/cat-cleaning.jpg')
  );
}

interface AnimatedServiceCardProps {
  index: number;
  children: React.ReactNode;
}

function AnimatedServiceCard({ index, children }: AnimatedServiceCardProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    const delay = Math.min(index, 6) * 45;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, translateY]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

interface Props {
  user: User;
  token: string;
  onBookingCreated: () => void;
}

export function CustomerExploreScreen({ user, token, onBookingCreated }: Props) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeBookingsByService, setActiveBookingsByService] = useState<Record<string, number>>({});
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);

  // Service detail modal state
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [detailReviews, setDetailReviews] = useState<ServiceReviewItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const loadCatalog = useCallback(
    async (
      category = selectedCategory,
      q = searchQuery,
      sort = sortBy,
      isRefresh = false,
    ) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (category !== 'ALL') params.set('category', category);
        if (q.trim()) params.set('q', q.trim());
        if (sort !== 'featured') params.set('sort', sort);

        const [svcRes, catRes, bookingsRes] = await Promise.all([
          apiFetch<{ services: ServiceItem[] }>(`/services?${params.toString()}`),
          apiFetch<{ categories: string[] }>('/services/categories'),
          apiFetch<{ bookings: BookingItem[] }>('/bookings/my', { token }).catch(() => ({
            bookings: [] as BookingItem[],
          })),
        ]);

        setServices(svcRes.services);
        setCategories(catRes.categories);

        const counts: Record<string, number> = {};
        for (const booking of bookingsRes.bookings ?? []) {
          if (ACTIVE_BOOKING_STATUSES.has(booking.status)) {
            counts[booking.serviceId] = (counts[booking.serviceId] ?? 0) + 1;
          }
        }
        setActiveBookingsByService(counts);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load services.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, searchQuery, sortBy, token],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog(selectedCategory, searchQuery, sortBy);
    }, 220);
    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery, sortBy, loadCatalog]);

  const sortedServices = useMemo(() => {
    const list = [...services];
    if (sortBy === 'price_asc') {
      return list.sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === 'price_desc') {
      return list.sort((a, b) => b.basePrice - a.basePrice);
    }
    if (sortBy === 'rating_desc') {
      return list.sort(
        (a, b) =>
          (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
          (b.reviewCount ?? 0) - (a.reviewCount ?? 0),
      );
    }
    if (sortBy === 'duration_asc') {
      return list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    }
    return list;
  }, [services, sortBy]);

  async function openServiceDetail(svc: ServiceItem) {
    setDetailService(svc);
    setDetailReviews([]);
    setDetailError('');
    setDetailLoading(true);
    try {
      const res = await apiFetch<{ service: ServiceItem; reviews: ServiceReviewItem[] }>(
        `/services/${svc.id}`,
      );
      setDetailService({ ...svc, ...res.service });
      setDetailReviews(res.reviews ?? []);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Could not load reviews.');
    } finally {
      setDetailLoading(false);
    }
  }

  const detailBookedCount = detailService ? (activeBookingsByService[detailService.id] ?? 0) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.brandHeaderRow}>
          <MobileBrandLogo compact />
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={12} color={PALETTE_SPEC.trust.primary} />
            <Text style={styles.trustText}>Verified pros</Text>
          </View>
        </View>

        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.greeting} numberOfLines={1}>
              Good day, {user.name.split(' ')[0]}
            </Text>
            <Text style={styles.headline} numberOfLines={1}>
              Book a home service
            </Text>
          </View>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={17} color={PALETTE_SPEC.text.muted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search AC repair, plumbing, cleaning..."
            placeholderTextColor={PALETTE_SPEC.text.muted}
          />
          {searchQuery ? (
            <TouchableOpacity activeOpacity={0.78} onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={17} color={PALETTE_SPEC.text.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {['ALL', ...categories].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.78}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat === 'ALL' ? 'All' : cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
        >
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.78}
                onPress={() => setSortBy(opt.key)}
                style={[styles.sortChip, active && styles.sortChipActive]}
              >
                <Text style={[styles.sortChipText, active && styles.sortChipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity activeOpacity={0.78} onPress={() => loadCatalog()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading && !refreshing ? (
        <View style={styles.skeletonList}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonCard}>
              <View style={styles.skeletonTop}>
                <SkeletonBox width={44} height={44} borderRadius={12} />
                <View style={{ flex: 1, gap: 6 }}>
                  <SkeletonBox width="45%" height={12} borderRadius={6} />
                  <SkeletonBox width="80%" height={16} borderRadius={6} />
                  <SkeletonBox width="95%" height={12} borderRadius={6} />
                </View>
              </View>
              <View style={styles.skeletonBottom}>
                <SkeletonBox width={70} height={20} borderRadius={6} />
                <SkeletonBox width={92} height={34} borderRadius={10} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={sortedServices}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCatalog(selectedCategory, searchQuery, sortBy, true)}
              tintColor={PALETTE_SPEC.trust.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={36} color={PALETTE_SPEC.text.muted} />
              <Text style={styles.emptyTitle}>No matching services</Text>
              <Text style={styles.emptySubtitle}>
                Try another category or clear your search term.
              </Text>
              {(selectedCategory !== 'ALL' || searchQuery) && (
                <TouchableOpacity
                  activeOpacity={0.78}
                  style={styles.clearBtn}
                  onPress={() => {
                    setSelectedCategory('ALL');
                    setSearchQuery('');
                    setSortBy('featured');
                  }}
                >
                  <Text style={styles.clearBtnText}>Reset filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item, index }) => {
            const visual = getCategoryVisual(item.category);
            const hasRating = item.avgRating != null && (item.reviewCount ?? 0) > 0;
            const activeBookedCount = activeBookingsByService[item.id] ?? 0;

            return (
              <AnimatedServiceCard index={index}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => openServiceDetail(item)}
                  style={styles.serviceCard}
                >
                  <View style={styles.cardMain}>
                    <Image
                      source={getServiceImageSource(item.name, item.category)}
                      style={styles.cardThumb}
                      resizeMode="cover"
                    />
                    <View style={styles.cardBody}>
                      <View style={styles.cardMetaRow}>
                        <Text style={styles.categoryLabel}>{item.category}</Text>
                        <Text style={styles.dotSep}>·</Text>
                        <Text style={styles.durationText}>
                          {formatDuration(item.durationMinutes)}
                        </Text>
                        {hasRating ? (
                          <>
                            <Text style={styles.dotSep}>·</Text>
                            <View style={styles.ratingInline}>
                              <Ionicons name="star" size={11} color={PALETTE_SPEC.star} />
                              <Text style={styles.ratingText}>
                                {item.avgRating!.toFixed(1)} ({item.reviewCount})
                              </Text>
                            </View>
                          </>
                        ) : null}
                      </View>
                      <View style={styles.titleRow}>
                        <Text style={styles.serviceTitle}>{item.name}</Text>
                        {activeBookedCount > 0 ? (
                          <View style={styles.bookedBadge}>
                            <Ionicons
                              name="checkmark-circle"
                              size={11}
                              color={PALETTE_SPEC.trust.primary}
                            />
                            <Text style={styles.bookedBadgeText}>
                              Booked ({activeBookedCount})
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.serviceDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.priceWrap}>
                      <Text style={styles.priceValue}>₹{item.basePrice}</Text>
                      <Text style={styles.priceNote}>base rate</Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.78}
                      style={styles.bookBtn}
                      onPress={() => setBookingService(item)}
                    >
                      <Text style={styles.bookBtnText}>Select Slot</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </AnimatedServiceCard>
            );
          }}
        />
      )}

      {/* Service Detail Modal */}
      <Modal
        visible={Boolean(detailService)}
        animationType="slide"
        transparent
        onRequestClose={() => setDetailService(null)}
      >
        <View style={styles.detailOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailService(null)} />
          {detailService ? (
            <View style={styles.detailSheet}>
              <View style={styles.detailHandle} />
              <View style={styles.detailHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailCategory}>{detailService.category}</Text>
                  <Text style={styles.detailTitle}>{detailService.name}</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => setDetailService(null)}
                  style={styles.detailCloseBtn}
                >
                  <Ionicons name="close" size={20} color={PALETTE_SPEC.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Image
                  source={getServiceImageSource(detailService.name, detailService.category)}
                  style={styles.detailBanner}
                  resizeMode="cover"
                />
                <View style={styles.detailStatsRow}>
                  <View style={styles.detailStatPill}>
                    <Ionicons name="cash-outline" size={14} color={PALETTE_SPEC.trust.primary} />
                    <Text style={styles.detailStatText}>₹{detailService.basePrice} base</Text>
                  </View>
                  <View style={styles.detailStatPill}>
                    <Ionicons name="time-outline" size={14} color={PALETTE_SPEC.trust.primary} />
                    <Text style={styles.detailStatText}>
                      {formatDuration(detailService.durationMinutes)}
                    </Text>
                  </View>
                  {detailService.avgRating != null && (detailService.reviewCount ?? 0) > 0 ? (
                    <View style={styles.detailRatingPill}>
                      <Ionicons name="star" size={13} color={PALETTE_SPEC.star} />
                      <Text style={styles.detailRatingText}>
                        {detailService.avgRating.toFixed(1)} ({detailService.reviewCount})
                      </Text>
                    </View>
                  ) : null}
                  {detailBookedCount > 0 ? (
                    <View style={styles.bookedBadge}>
                      <Ionicons
                        name="checkmark-circle"
                        size={12}
                        color={PALETTE_SPEC.trust.primary}
                      />
                      <Text style={styles.bookedBadgeText}>
                        {detailBookedCount} active booking{detailBookedCount > 1 ? 's' : ''}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.detailSectionLabel}>What's included</Text>
                <Text style={styles.detailDescription}>{detailService.description}</Text>

                <Text style={styles.detailSectionLabel}>Recent customer reviews</Text>
                {detailLoading ? (
                  <View style={{ gap: 8 }}>
                    <SkeletonBox height={68} borderRadius={12} />
                    <SkeletonBox height={68} borderRadius={12} />
                  </View>
                ) : detailError ? (
                  <Text style={styles.detailMuted}>{detailError}</Text>
                ) : detailReviews.length === 0 ? (
                  <View style={styles.noReviewsBox}>
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={18}
                      color={PALETTE_SPEC.text.muted}
                    />
                    <Text style={styles.detailMuted}>
                      No customer reviews yet. Be the first to rate this service!
                    </Text>
                  </View>
                ) : (
                  <View style={styles.reviewsList}>
                    {detailReviews.map((rev) => (
                      <View key={rev.id} style={styles.reviewCard}>
                        <View style={styles.reviewCardTop}>
                          <Text style={styles.reviewerName}>
                            {rev.customer?.name ?? 'Verified Customer'}
                          </Text>
                          <View style={styles.ratingInline}>
                            <Ionicons name="star" size={12} color={PALETTE_SPEC.star} />
                            <Text style={styles.reviewScore}>{rev.rating}/5</Text>
                          </View>
                        </View>
                        <Text style={styles.reviewBody}>{rev.comment}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.78}
                style={styles.detailCtaBtn}
                onPress={() => {
                  const chosen = detailService;
                  setDetailService(null);
                  setTimeout(() => setBookingService(chosen), 180);
                }}
              >
                <Text style={styles.detailCtaText}>
                  Select Slot · ₹{detailService.basePrice}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Modal>

      <BookingModal
        service={bookingService}
        token={token}
        onClose={() => setBookingService(null)}
        onBooked={() => {
          setBookingService(null);
          showAlert(
            'Request submitted',
            'Your booking is awaiting provider confirmation. You can track progress in Bookings.',
          );
          onBookingCreated();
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
  topHeader: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE_SPEC.border.subtle,
  },
  brandHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    fontSize: 11,
    fontWeight: '500',
    color: PALETTE_SPEC.text.secondary,
  },
  headline: {
    fontSize: 19,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PALETTE_SPEC.trust.tint,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.trust.border,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.trust.primary,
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
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: PALETTE_SPEC.text.primary,
    paddingVertical: 0,
  },
  categoryRow: {
    paddingTop: 9,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.surface,
  },
  catChipActive: {
    backgroundColor: PALETTE_SPEC.trust.primary,
    borderColor: PALETTE_SPEC.trust.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  catChipTextActive: {
    color: PALETTE_SPEC.text.inversePrimary,
  },
  sortRow: {
    paddingTop: 8,
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.muted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sortChipActive: {
    backgroundColor: PALETTE_SPEC.trust.tint,
    borderColor: PALETTE_SPEC.trust.border,
  },
  sortChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  sortChipTextActive: {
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
    color: PALETTE_SPEC.danger.text,
    fontSize: 12,
    flex: 1,
  },
  retryText: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 12,
  },
  skeletonList: {
    padding: 16,
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    gap: 14,
  },
  skeletonTop: {
    flexDirection: 'row',
    gap: 12,
  },
  skeletonBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  serviceCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  cardMain: {
    flexDirection: 'row',
    gap: 12,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  detailBanner: {
    width: '100%',
    height: 144,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.link,
  },
  dotSep: {
    fontSize: 11,
    color: PALETTE_SPEC.text.muted,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '500',
    color: PALETTE_SPEC.text.secondary,
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: PALETTE_SPEC.star,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    flexShrink: 1,
  },
  bookedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PALETTE_SPEC.trust.tint,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.trust.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  bookedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: PALETTE_SPEC.trust.primary,
  },
  serviceDesc: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 4,
    lineHeight: 17,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: PALETTE_SPEC.bg.muted,
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  priceNote: {
    fontSize: 11,
    color: PALETTE_SPEC.text.muted,
  },
  bookBtn: {
    backgroundColor: PALETTE_SPEC.cta.primary,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
  },
  bookBtnText: {
    color: PALETTE_SPEC.cta.text,
    fontSize: 12,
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
  clearBtn: {
    marginTop: 14,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.surface,
  },
  clearBtnText: {
    color: PALETTE_SPEC.text.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 55, 82, 0.48)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
    maxHeight: '85%',
  },
  detailHandle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.border.subtle,
    alignSelf: 'center',
    marginBottom: 14,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  detailCategory: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.link,
    marginBottom: 2,
  },
  detailTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  detailCloseBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  detailStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  detailStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  detailStatText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.primary,
  },
  detailRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: PALETTE_SPEC.status.PENDING.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.status.PENDING.border,
  },
  detailRatingText: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE_SPEC.star,
  },
  detailSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE_SPEC.text.secondary,
    marginBottom: 6,
    marginTop: 6,
  },
  detailDescription: {
    fontSize: 14,
    color: PALETTE_SPEC.text.primary,
    lineHeight: 20,
    marginBottom: 14,
  },
  reviewsList: {
    gap: 8,
    paddingBottom: 12,
  },
  reviewCard: {
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    borderRadius: 12,
    padding: 12,
  },
  reviewCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewerName: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  reviewScore: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE_SPEC.star,
  },
  reviewBody: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    lineHeight: 17,
  },
  noReviewsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    marginBottom: 12,
  },
  detailMuted: {
    flex: 1,
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
  },
  detailCtaBtn: {
    marginTop: 14,
    backgroundColor: PALETTE_SPEC.cta.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  detailCtaText: {
    color: PALETTE_SPEC.cta.text,
    fontSize: 15,
    fontWeight: '700',
  },
});

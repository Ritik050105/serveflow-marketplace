import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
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
import type { ServiceItem, ServiceReviewItem, User } from '../lib/types';
import { MobileBrandLogo } from '../components/BrandLogo';
import { SkeletonBox } from '../components/SkeletonBox';
import { BookingModal } from '../components/BookingModal';
import { COLORS, formatDuration, getCategoryVisual } from '../theme/tokens';

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'duration_asc';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'featured', label: 'Featured' },
  { key: 'price_asc', label: 'Price ↑' },
  { key: 'price_desc', label: 'Price ↓' },
  { key: 'rating_desc', label: 'Top Rated' },
  { key: 'duration_asc', label: 'Quickest' },
];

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

        const [svcRes, catRes] = await Promise.all([
          apiFetch<{ services: ServiceItem[] }>(`/services?${params.toString()}`),
          apiFetch<{ categories: string[] }>('/services/categories'),
        ]);
        setServices(svcRes.services);
        setCategories(catRes.categories);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to load services.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, searchQuery, sortBy],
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

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.brandHeaderRow}>
          <MobileBrandLogo compact />
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.primary} />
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
          <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search AC repair, plumbing, cleaning..."
            placeholderTextColor={COLORS.textMuted}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={17} color={COLORS.textMuted} />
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
          <TouchableOpacity onPress={() => loadCatalog()}>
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
              tintColor={COLORS.obsidian}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No matching services</Text>
              <Text style={styles.emptySubtitle}>
                Try another category or clear your search term.
              </Text>
              {(selectedCategory !== 'ALL' || searchQuery) && (
                <TouchableOpacity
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
            return (
              <AnimatedServiceCard index={index}>
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => openServiceDetail(item)}
                  style={styles.serviceCard}
                >
                  <View style={styles.cardMain}>
                    <View style={[styles.iconTile, { backgroundColor: visual.bg }]}>
                      <Ionicons name={visual.icon} size={22} color={visual.fg} />
                    </View>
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
                              <Ionicons name="star" size={11} color={COLORS.amber} />
                              <Text style={styles.ratingText}>
                                {item.avgRating!.toFixed(1)} ({item.reviewCount})
                              </Text>
                            </View>
                          </>
                        ) : null}
                      </View>
                      <Text style={styles.serviceTitle}>{item.name}</Text>
                      <Text style={styles.serviceDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.priceWrap}>
                      <Text style={styles.priceValue}>${item.basePrice}</Text>
                      <Text style={styles.priceNote}>base rate</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.bookBtn}
                      onPress={() => setBookingService(item)}
                    >
                      <Text style={styles.bookBtnText}>Select slot</Text>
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
                  onPress={() => setDetailService(null)}
                  style={styles.detailCloseBtn}
                >
                  <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailStatsRow}>
                  <View style={styles.detailStatPill}>
                    <Ionicons name="cash-outline" size={14} color={COLORS.obsidian} />
                    <Text style={styles.detailStatText}>${detailService.basePrice} base</Text>
                  </View>
                  <View style={styles.detailStatPill}>
                    <Ionicons name="time-outline" size={14} color={COLORS.obsidian} />
                    <Text style={styles.detailStatText}>
                      {formatDuration(detailService.durationMinutes)}
                    </Text>
                  </View>
                  {detailService.avgRating != null && (detailService.reviewCount ?? 0) > 0 ? (
                    <View style={styles.detailRatingPill}>
                      <Ionicons name="star" size={13} color={COLORS.amber} />
                      <Text style={styles.detailRatingText}>
                        {detailService.avgRating.toFixed(1)} ({detailService.reviewCount})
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
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={COLORS.textMuted} />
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
                            <Ionicons name="star" size={12} color={COLORS.amber} />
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
                style={styles.detailCtaBtn}
                onPress={() => {
                  const chosen = detailService;
                  setDetailService(null);
                  setBookingService(chosen);
                }}
              >
                <Text style={styles.detailCtaText}>Select Slot · ${detailService.basePrice}</Text>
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
          Alert.alert(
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
    backgroundColor: COLORS.background,
  },
  topHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    color: COLORS.textSecondary,
  },
  headline: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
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
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  catChipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  sortRow: {
    paddingTop: 8,
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sortChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  sortChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sortChipTextActive: {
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
    color: COLORS.dangerText,
    fontSize: 12,
    flex: 1,
  },
  retryText: {
    color: COLORS.obsidian,
    fontWeight: '600',
    fontSize: 12,
    marginLeft: 12,
  },
  skeletonList: {
    padding: 16,
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardMain: {
    flexDirection: 'row',
    gap: 12,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: COLORS.primary,
  },
  dotSep: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.amber,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 3,
  },
  serviceDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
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
    borderTopColor: '#F1F5F9',
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  priceNote: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  bookBtn: {
    backgroundColor: COLORS.obsidian,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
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
  clearBtn: {
    marginTop: 14,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  clearBtnText: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    backgroundColor: COLORS.surface,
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
    backgroundColor: '#CBD5E1',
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
    color: COLORS.primary,
    marginBottom: 2,
  },
  detailTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  detailCloseBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
  },
  detailStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailStatText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  detailRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  detailRatingText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amber,
  },
  detailSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 6,
  },
  detailDescription: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
    marginBottom: 14,
  },
  reviewsList: {
    gap: 8,
    paddingBottom: 12,
  },
  reviewCard: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textPrimary,
  },
  reviewScore: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amber,
  },
  reviewBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  noReviewsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  detailMuted: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  detailCtaBtn: {
    marginTop: 14,
    backgroundColor: COLORS.obsidian,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  detailCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

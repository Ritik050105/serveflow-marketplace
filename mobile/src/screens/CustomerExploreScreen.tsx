import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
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
import type { ServiceItem, User } from '../lib/types';
import { BookingModal } from '../components/BookingModal';
import { COLORS, formatDuration, getCategoryVisual } from '../theme/tokens';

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
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);

  const loadCatalog = useCallback(
    async (category = selectedCategory, q = searchQuery, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (category !== 'ALL') params.set('category', category);
        if (q.trim()) params.set('q', q.trim());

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
    [selectedCategory, searchQuery],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog(selectedCategory, searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery, loadCatalog]);

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Good day, {user.name.split(' ')[0]}</Text>
            <Text style={styles.headline}>Book a home service</Text>
          </View>
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={13} color={COLORS.primary} />
            <Text style={styles.trustText}>Verified pros</Text>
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
            <View key={i} style={styles.skeletonCard} />
          ))}
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCatalog(selectedCategory, searchQuery, true)}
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
                  }}
                >
                  <Text style={styles.clearBtnText}>Reset filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const visual = getCategoryVisual(item.category);
            return (
              <View style={styles.serviceCard}>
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
              </View>
            );
          }}
        />
      )}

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
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  greeting: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  headline: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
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
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  categoryRow: {
    paddingTop: 12,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginRight: 7,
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
    height: 136,
    borderRadius: 14,
    backgroundColor: '#EAE8E2',
  },
  listContent: {
    padding: 16,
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
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    borderTopColor: '#F1EFEA',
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
});

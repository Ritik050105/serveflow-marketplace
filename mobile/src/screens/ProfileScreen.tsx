import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, API_BASE_URL } from '../lib/api';
import type { BookingItem, User } from '../lib/types';
import { MobileBrandLogo } from '../components/BrandLogo';
import { SkeletonBox } from '../components/SkeletonBox';
import { StatusPill } from '../components/StatusPill';
import { PALETTE_SPEC } from '../theme/tokens';

interface RoleStats {
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  tertiaryLabel: string;
  tertiaryValue: string;
}

const CUSTOMER_TIPS = [
  'Book at least one slot ahead for faster same-day pro matching.',
  'Pending requests can be cancelled anytime before a pro accepts.',
  'Leave a review after completion to help neighbors choose trusted pros.',
];

const PROVIDER_TIPS = [
  'Schedule conflicts automatically pause Accept on overlapping slots.',
  'Tap Start Service on arrival and Mark Completed once work wraps up.',
  'High customer ratings improve trust and repeat bookings.',
];

export function ProfileScreen({
  user,
  token,
  onLogout,
}: {
  user: User;
  token: string;
  onLogout: () => void;
}) {
  const [stats, setStats] = useState<RoleStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoadingStats(true);

      try {
        if (user.role === 'CUSTOMER') {
          const res = await apiFetch<{ bookings: BookingItem[] }>('/bookings/my', { token });
          const all = res.bookings ?? [];
          const completed = all.filter((b) => b.status === 'COMPLETED');
          const active = all.filter((b) =>
            ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status),
          );
          setStats({
            primaryLabel: 'Total Bookings',
            primaryValue: String(all.length),
            secondaryLabel: 'Completed',
            secondaryValue: String(completed.length),
            tertiaryLabel: 'Active',
            tertiaryValue: String(active.length),
          });
        } else {
          const res = await apiFetch<{
            incoming: BookingItem[];
            assigned: BookingItem[];
          }>('/bookings/my', { token });
          const assigned = res.assigned ?? [];
          const completed = assigned.filter((b) => b.status === 'COMPLETED');
          const ratings = completed
            .map((b) => b.review?.rating)
            .filter((r): r is number => typeof r === 'number');
          const avg =
            ratings.length > 0
              ? `${(ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1)} ★`
              : '—';
          const active = assigned.filter((b) =>
            ['ACCEPTED', 'IN_PROGRESS'].includes(b.status),
          );
          setStats({
            primaryLabel: 'Completed Jobs',
            primaryValue: String(completed.length),
            secondaryLabel: 'Avg Rating',
            secondaryValue: avg,
            tertiaryLabel: 'Scheduled',
            tertiaryValue: String(active.length),
          });
        }
      } catch {
        setStats(null);
      } finally {
        setLoadingStats(false);
        setRefreshing(false);
      }
    },
    [user.role, token],
  );

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tips = user.role === 'CUSTOMER' ? CUSTOMER_TIPS : PROVIDER_TIPS;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadStats(true)}
          tintColor={PALETTE_SPEC.trust.primary}
        />
      }
    >
      <View style={styles.topRow}>
        <Text style={styles.pageTitle}>Account</Text>
        <MobileBrandLogo compact hideWordmark />
      </View>

      {/* Harbor Navy profile header card */}
      <View style={styles.heroCard}>
        <View style={styles.heroGlow} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>

        <View style={styles.badges}>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>
              {user.role === 'CUSTOMER' ? 'Customer' : 'Service Provider'}
            </Text>
          </View>
          {user.role === 'PROVIDER' && <StatusPill status={user.providerStatus} />}
        </View>

        {user.specialty ? (
          <Text style={styles.specialty}>Trade: {user.specialty}</Text>
        ) : null}
      </View>

      {/* Role-specific stats summary */}
      <View style={styles.statsCard}>
        <Text style={styles.sectionHeading}>
          {user.role === 'CUSTOMER' ? 'Booking Summary' : 'Performance Summary'}
        </Text>
        {loadingStats ? (
          <View style={styles.statsSkeletonRow}>
            <SkeletonBox width="30%" height={48} borderRadius={10} />
            <SkeletonBox width="30%" height={48} borderRadius={10} />
            <SkeletonBox width="30%" height={48} borderRadius={10} />
          </View>
        ) : stats ? (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.primaryValue}</Text>
              <Text style={styles.statLabel}>{stats.primaryLabel}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.secondaryValue}</Text>
              <Text style={styles.statLabel}>{stats.secondaryLabel}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.tertiaryValue}</Text>
              <Text style={styles.statLabel}>{stats.tertiaryLabel}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.statsFallback}>Pull down to refresh your latest stats.</Text>
        )}
      </View>

      {/* Role-adapted profile info card */}
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Phone</Text>
          <Text style={styles.infoValue}>{user.phone ?? 'Not provided'}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Account Role</Text>
          <Text style={styles.infoValue}>
            {user.role === 'CUSTOMER'
              ? 'Homeowner / Customer'
              : user.providerStatus === 'APPROVED'
                ? 'Verified Field Pro'
                : user.providerStatus === 'SUSPENDED'
                  ? 'Account Suspended'
                  : 'Pending Approval'}
          </Text>
        </View>
        {user.role === 'PROVIDER' && user.specialty ? (
          <>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Primary Trade</Text>
              <Text style={styles.infoValue}>{user.specialty}</Text>
            </View>
          </>
        ) : null}
      </View>

      {/* Helpful quick tips */}
      <View style={styles.tipsCard}>
        <View style={styles.tipsHeader}>
          <Ionicons name="sparkles-outline" size={15} color={PALETTE_SPEC.cta.primary} />
          <Text style={styles.tipsTitle}>
            {user.role === 'CUSTOMER' ? 'Booking Tips' : 'Pro Dispatch Tips'}
          </Text>
        </View>
        {tips.map((tip, idx) => (
          <View key={idx} style={styles.tipRow}>
            <View style={styles.tipDot} />
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity activeOpacity={0.78} style={styles.logoutBtn} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={17} color={PALETTE_SPEC.danger.text} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={styles.serverCaption} numberOfLines={1}>
        Connected to {API_BASE_URL}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    letterSpacing: -0.3,
  },
  heroCard: {
    backgroundColor: PALETTE_SPEC.trust.primary,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.inverse,
    padding: 22,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: 'rgba(224, 163, 52, 0.16)',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.trust.hover,
    borderWidth: 1.5,
    borderColor: PALETTE_SPEC.trust.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: PALETTE_SPEC.trust.tint,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE_SPEC.text.inversePrimary,
  },
  email: {
    fontSize: 13,
    color: PALETTE_SPEC.text.inverseSecondary,
    marginTop: 2,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  rolePill: {
    backgroundColor: PALETTE_SPEC.trust.hover,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.inverse,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.inversePrimary,
  },
  specialty: {
    fontSize: 12,
    color: PALETTE_SPEC.text.inverseSecondary,
    marginTop: 10,
  },
  statsCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 16,
    padding: 15,
    marginTop: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE_SPEC.text.secondary,
    marginBottom: 12,
  },
  statsSkeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  statLabel: {
    fontSize: 11,
    color: PALETTE_SPEC.text.muted,
    marginTop: 2,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: PALETTE_SPEC.border.subtle,
  },
  statsFallback: {
    fontSize: 12,
    color: PALETTE_SPEC.text.muted,
  },
  infoCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  infoLabel: {
    fontSize: 13,
    color: PALETTE_SPEC.text.secondary,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '500',
    color: PALETTE_SPEC.text.primary,
    flex: 1,
    textAlign: 'right',
  },
  tipsCard: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 14,
    padding: 15,
    marginTop: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    gap: 8,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  tipsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  tipDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.cta.primary,
    marginTop: 6,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    lineHeight: 17,
  },
  logoutBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    borderRadius: 12,
    paddingVertical: 13,
  },
  logoutText: {
    color: PALETTE_SPEC.danger.text,
    fontSize: 14,
    fontWeight: '700',
  },
  serverCaption: {
    marginTop: 16,
    fontSize: 11,
    color: PALETTE_SPEC.text.muted,
    textAlign: 'center',
  },
});

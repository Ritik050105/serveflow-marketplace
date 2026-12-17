import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';
import type { BookingStatus, ProviderStatus } from '../lib/types';

const STATUS_META: Record<
  BookingStatus | ProviderStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  PENDING: { label: 'Pending', bg: COLORS.warningBg, text: COLORS.warningText, dot: '#F59E0B' },
  ACCEPTED: { label: 'Accepted', bg: COLORS.infoBg, text: COLORS.infoText, dot: '#0284C7' },
  IN_PROGRESS: { label: 'In Progress', bg: COLORS.primarySoft, text: COLORS.primary, dot: '#0D9488' },
  COMPLETED: { label: 'Completed', bg: COLORS.successBg, text: COLORS.successText, dot: '#059669' },
  CANCELLED: { label: 'Cancelled', bg: '#F4F4F5', text: '#52525B', dot: '#A1A1AA' },
  APPROVED: { label: 'Verified Pro', bg: COLORS.successBg, text: COLORS.successText, dot: '#059669' },
  SUSPENDED: { label: 'Suspended', bg: COLORS.dangerBg, text: COLORS.dangerText, dot: '#E11D48' },
};

export function StatusPill({ status }: { status: BookingStatus | ProviderStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  return (
    <View style={[styles.pill, { backgroundColor: meta.bg }]}>
      <View style={[styles.dot, { backgroundColor: meta.dot }]} />
      <Text style={[styles.text, { color: meta.text }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});

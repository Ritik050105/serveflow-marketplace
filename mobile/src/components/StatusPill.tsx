import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PALETTE_SPEC } from '../theme/tokens';
import type { BookingStatus, ProviderStatus } from '../lib/types';

const STATUS_META: Record<
  BookingStatus | ProviderStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  PENDING: { label: 'Pending', ...PALETTE_SPEC.status.PENDING },
  ACCEPTED: { label: 'Accepted', ...PALETTE_SPEC.status.ACCEPTED },
  IN_PROGRESS: { label: 'In Progress', ...PALETTE_SPEC.status.IN_PROGRESS },
  COMPLETED: { label: 'Completed', ...PALETTE_SPEC.status.COMPLETED },
  APPROVED: { label: 'Verified Pro', ...PALETTE_SPEC.status.APPROVED },
  CANCELLED: { label: 'Cancelled', ...PALETTE_SPEC.status.CANCELLED },
  SUSPENDED: { label: 'Suspended', ...PALETTE_SPEC.status.SUSPENDED },
};

export function StatusPill({ status }: { status: BookingStatus | ProviderStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: meta.bg, borderColor: meta.border },
      ]}
    >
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
    borderWidth: 1,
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

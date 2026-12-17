import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';
import type { BookingStatus, ProviderStatus } from '../lib/types';

const STATUS_MAP: Record<BookingStatus | ProviderStatus, { bg: string; text: string }> = {
  PENDING: { bg: COLORS.warningBg, text: COLORS.warningText },
  ACCEPTED: { bg: COLORS.primaryLight, text: COLORS.primary },
  IN_PROGRESS: { bg: COLORS.infoBg, text: COLORS.infoText },
  COMPLETED: { bg: COLORS.successBg, text: COLORS.successText },
  CANCELLED: { bg: COLORS.dangerBg, text: COLORS.dangerText },
  APPROVED: { bg: COLORS.successBg, text: COLORS.successText },
  SUSPENDED: { bg: COLORS.dangerBg, text: COLORS.dangerText },
};

export function StatusPill({ status }: { status: BookingStatus | ProviderStatus }) {
  const colors = STATUS_MAP[status] ?? { bg: COLORS.primaryLight, text: COLORS.primary };
  return (
    <View style={[styles.pill, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>{status.replace('_', ' ')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

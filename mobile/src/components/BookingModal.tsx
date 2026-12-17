import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import type { ServiceItem } from '../lib/types';
import { COLORS, formatDuration } from '../theme/tokens';

const ADDRESS_PRESETS = [
  { label: 'Home', value: '402 Maple Residency, Indiranagar' },
  { label: 'Office', value: '18 Oakwood Tech Park, Koramangala' },
];

const TIME_SLOTS = [
  { value: '09:00-11:00', label: '9:00 – 11:00 AM' },
  { value: '11:00-13:00', label: '11:00 AM – 1:00 PM' },
  { value: '14:00-16:00', label: '2:00 – 4:00 PM' },
  { value: '16:00-18:00', label: '4:00 – 6:00 PM' },
  { value: '18:00-20:00', label: '6:00 – 8:00 PM' },
];

function getUpcomingDays(count = 7) {
  const days: Array<{ iso: string; dayLabel: string; numLabel: string; monthLabel: string }> = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const dayLabel =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tmrw'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
    const numLabel = String(d.getDate());
    const monthLabel = d.toLocaleDateString('en-US', { month: 'short' });
    days.push({ iso, dayLabel, numLabel, monthLabel });
  }
  return days;
}

interface BookingModalProps {
  service: ServiceItem | null;
  token: string;
  onClose: () => void;
  onBooked: () => void;
}

export function BookingModal({ service, token, onClose, onBooked }: BookingModalProps) {
  const days = useMemo(() => getUpcomingDays(7), []);
  const [selectedDate, setSelectedDate] = useState(days[1]?.iso ?? days[0].iso);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0].value);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!service) return null;

  async function handleConfirm() {
    setError('');
    if (address.trim().length < 5) {
      setError('Please enter a complete street or apartment address.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/bookings', {
        method: 'POST',
        token,
        body: JSON.stringify({
          serviceId: service!.id,
          address: address.trim(),
          notes: notes.trim() || undefined,
          scheduledDate: selectedDate,
          timeSlot: selectedSlot,
        }),
      });
      setAddress('');
      setNotes('');
      onBooked();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={Boolean(service)} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.categoryTag}>{service.category}</Text>
              <Text style={styles.title}>{service.name}</Text>
              <Text style={styles.subtitle}>
                Est. {formatDuration(service.durationMinutes)} · Upfront pricing
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.dangerText} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Choose day</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {days.map((d) => {
                const active = selectedDate === d.iso;
                return (
                  <TouchableOpacity
                    key={d.iso}
                    onPress={() => setSelectedDate(d.iso)}
                    style={[styles.dateChip, active && styles.dateChipActive]}
                  >
                    <Text style={[styles.dateDay, active && styles.dateTextActive]}>
                      {d.dayLabel}
                    </Text>
                    <Text style={[styles.dateNum, active && styles.dateTextActive]}>
                      {d.numLabel}
                    </Text>
                    <Text style={[styles.dateMonth, active && styles.dateTextActive]}>
                      {d.monthLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Arrival window</Text>
            <View style={styles.slotGrid}>
              {TIME_SLOTS.map((slot) => {
                const active = selectedSlot === slot.value;
                return (
                  <TouchableOpacity
                    key={slot.value}
                    onPress={() => setSelectedSlot(slot.value)}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                  >
                    <Text style={[styles.slotText, active && styles.slotTextActive]}>
                      {slot.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Service address</Text>
            <View style={styles.presetRow}>
              {ADDRESS_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.presetChip,
                    address === preset.value && styles.presetChipActive,
                  ]}
                  onPress={() => setAddress(preset.value)}
                >
                  <Ionicons
                    name={preset.label === 'Home' ? 'home-outline' : 'business-outline'}
                    size={13}
                    color={address === preset.value ? COLORS.primary : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.presetText,
                      address === preset.value && styles.presetTextActive,
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              placeholder="Flat / House No., Building, Street"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Notes for your pro (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Gate instructions, issue details..."
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Estimated total</Text>
              <Text style={styles.summaryValue}>${service.basePrice}</Text>
            </View>

            <TouchableOpacity
              style={[styles.confirmBtn, submitting && { opacity: 0.65 }]}
              onPress={handleConfirm}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmText}>Request Booking</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 22, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    maxHeight: '90%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#D4D4D8',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  categoryTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: COLORS.background,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 11,
    borderRadius: 10,
    marginBottom: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.dangerText,
    fontWeight: '500',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 14,
    marginBottom: 8,
  },
  dateChip: {
    width: 66,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 8,
    alignItems: 'center',
  },
  dateChipActive: {
    borderColor: COLORS.obsidian,
    backgroundColor: COLORS.obsidian,
  },
  dateDay: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  dateNum: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginVertical: 2,
  },
  dateMonth: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  dateTextActive: {
    color: '#FFFFFF',
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    width: '48.5%',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
  },
  slotChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  slotTextActive: {
    color: COLORS.primary,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  presetChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  presetTextActive: {
    color: COLORS.primary,
  },
  input: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  notesInput: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  confirmBtn: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

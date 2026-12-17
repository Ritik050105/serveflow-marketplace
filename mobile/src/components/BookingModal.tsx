import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import {
  DEFAULT_TIME_SLOTS,
  formatLocalIsoDate,
  formatSlotLabel,
  isSlotPastToday,
} from '../lib/slots';
import type { BookingItem, ServiceItem } from '../lib/types';
import { COLORS, formatDuration } from '../theme/tokens';

const ADDRESS_PRESETS = [
  { label: 'Home', value: '402 Maple Residency, Indiranagar' },
  { label: 'Office', value: '18 Oakwood Tech Park, Koramangala' },
];

interface DayOption {
  iso: string;
  dayLabel: string;
  numLabel: string;
  monthLabel: string;
}

function getUpcomingDays(count = 7): DayOption[] {
  const days: DayOption[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const iso = formatLocalIsoDate(d);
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
  const todayIso = days[0].iso;
  const defaultDate = days[1]?.iso ?? days[0].iso;

  const [slots, setSlots] = useState<string[]>([...DEFAULT_TIME_SLOTS]);
  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [selectedSlot, setSelectedSlot] = useState<string>(DEFAULT_TIME_SLOTS[0]);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeBookings, setActiveBookings] = useState<BookingItem[]>([]);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(420)).current;

  // Reset form state and trigger smooth separate backdrop + sheet animation when modal opens/changes service
  useEffect(() => {
    if (!service) {
      setSelectedDate(defaultDate);
      setSelectedSlot(DEFAULT_TIME_SLOTS[0]);
      setAddress('');
      setNotes('');
      setError('');
      return;
    }

    setSelectedDate(defaultDate);
    setSelectedSlot(DEFAULT_TIME_SLOTS[0]);
    setAddress('');
    setNotes('');
    setError('');

    backdropOpacity.setValue(0);
    sheetTranslateY.setValue(420);
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: 18,
        bounciness: 3,
      }),
    ]).start();
  }, [service?.id, defaultDate, backdropOpacity, sheetTranslateY]);

  // Fetch server-configured slots and customer's active bookings for duplicate detection
  useEffect(() => {
    if (!service) return;
    let active = true;

    async function hydrateBookingContext() {
      const [slotsRes, myBookingsRes] = await Promise.allSettled([
        apiFetch<{ slots: string[] }>('/bookings/slots'),
        apiFetch<{ bookings: BookingItem[] }>('/bookings/my', { token }),
      ]);

      if (!active) return;

      if (slotsRes.status === 'fulfilled' && Array.isArray(slotsRes.value.slots) && slotsRes.value.slots.length > 0) {
        setSlots(slotsRes.value.slots);
      }

      if (myBookingsRes.status === 'fulfilled' && Array.isArray(myBookingsRes.value.bookings)) {
        setActiveBookings(
          myBookingsRes.value.bookings.filter((b) => b.status !== 'CANCELLED'),
        );
      }
    }

    hydrateBookingContext();
    return () => {
      active = false;
    };
  }, [service?.id, token]);

  const slotStates = useMemo(() => {
    const isToday = selectedDate === todayIso;
    const now = new Date();
    return slots.map((slot) => {
      const isPast = isToday && isSlotPastToday(slot, now);
      const isDuplicate = Boolean(
        service &&
          activeBookings.some(
            (b) =>
              b.serviceId === service.id &&
              b.scheduledDate === selectedDate &&
              b.timeSlot === slot,
          ),
      );
      return {
        value: slot,
        label: formatSlotLabel(slot),
        isPast,
        isDuplicate,
        disabled: isPast || isDuplicate,
      };
    });
  }, [slots, selectedDate, todayIso, service, activeBookings]);

  // If the currently selected slot becomes disabled (e.g. switching to Today), select first available slot
  useEffect(() => {
    const current = slotStates.find((s) => s.value === selectedSlot);
    if (current && current.disabled) {
      const firstOpen = slotStates.find((s) => !s.disabled);
      if (firstOpen) {
        setSelectedSlot(firstOpen.value);
      }
    }
  }, [slotStates, selectedSlot]);

  if (!service) return null;

  const selectedSlotMeta = slotStates.find((s) => s.value === selectedSlot);
  const noOpenSlotsForDay = slotStates.every((s) => s.disabled);

  async function handleConfirm() {
    setError('');
    if (selectedSlotMeta?.isPast) {
      setError('This arrival window has already passed for today. Please choose another time.');
      return;
    }
    if (selectedSlotMeta?.isDuplicate) {
      setError('You already have an active booking for this service and time slot.');
      return;
    }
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
    <Modal visible={Boolean(service)} animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.keyboardRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalContainer}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          </Animated.View>

          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: sheetTranslateY }] }]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.categoryTag}>{service.category}</Text>
                <Text style={styles.title}>{service.name}</Text>
                <Text style={styles.subtitle}>
                  Est. {formatDuration(service.durationMinutes)} · Upfront pricing
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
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
                {slotStates.map((slot) => {
                  const active = selectedSlot === slot.value && !slot.disabled;
                  return (
                    <TouchableOpacity
                      key={slot.value}
                      disabled={slot.disabled}
                      onPress={() => setSelectedSlot(slot.value)}
                      style={[
                        styles.slotChip,
                        active && styles.slotChipActive,
                        slot.disabled && styles.slotChipDisabled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slotText,
                          active && styles.slotTextActive,
                          slot.disabled && styles.slotTextDisabled,
                        ]}
                      >
                        {slot.label}
                      </Text>
                      {slot.isDuplicate ? (
                        <View style={styles.duplicateBadge}>
                          <Text style={styles.duplicateBadgeText}>Already booked</Text>
                        </View>
                      ) : slot.isPast ? (
                        <Text style={styles.pastBadgeText}>Passed</Text>
                      ) : null}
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
                style={[
                  styles.confirmBtn,
                  (submitting || noOpenSlotsForDay) && { opacity: 0.6 },
                ]}
                onPress={handleConfirm}
                disabled={submitting || noOpenSlotsForDay}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmText}>
                    {noOpenSlotsForDay ? 'No open slots today' : 'Request Booking'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: {
    flex: 1,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
    maxHeight: '90%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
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
    backgroundColor: COLORS.surfaceMuted,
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
    backgroundColor: COLORS.background,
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
    flexBasis: '47%',
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  slotChipDisabled: {
    opacity: 0.55,
    backgroundColor: COLORS.surfaceMuted,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  slotTextActive: {
    color: COLORS.primary,
  },
  slotTextDisabled: {
    color: COLORS.textMuted,
  },
  duplicateBadge: {
    marginTop: 4,
    backgroundColor: COLORS.warningBg,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  duplicateBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.warningText,
  },
  pastBadgeText: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textMuted,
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
    backgroundColor: COLORS.background,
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
    backgroundColor: COLORS.background,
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

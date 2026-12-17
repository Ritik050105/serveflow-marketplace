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
import { formatDuration, PALETTE_SPEC } from '../theme/tokens';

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
  const slotUnavailable = noOpenSlotsForDay || Boolean(selectedSlotMeta?.disabled);
  const isCtaDisabled = submitting || slotUnavailable;

  let ctaLabel = 'Request Booking';
  if (selectedSlotMeta?.isPast || (noOpenSlotsForDay && selectedDate === todayIso)) {
    ctaLabel = 'Past slot';
  } else if (selectedSlotMeta?.isDuplicate) {
    ctaLabel = 'Slot already booked';
  } else if (noOpenSlotsForDay) {
    ctaLabel = 'No open slots';
  }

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
                activeOpacity={0.78}
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color={PALETTE_SPEC.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color={PALETTE_SPEC.danger.text} />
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
                      activeOpacity={0.78}
                      onPress={() => setSelectedDate(d.iso)}
                      style={[styles.dateChip, active && styles.dateChipActive]}
                    >
                      <Text style={[styles.dateDay, active && styles.dateTextSecondaryActive]}>
                        {d.dayLabel}
                      </Text>
                      <Text style={[styles.dateNum, active && styles.dateTextActive]}>
                        {d.numLabel}
                      </Text>
                      <Text style={[styles.dateMonth, active && styles.dateTextSecondaryActive]}>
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
                      activeOpacity={0.78}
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
                {ADDRESS_PRESETS.map((preset) => {
                  const isActive = address === preset.value;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      activeOpacity={0.78}
                      style={[styles.presetChip, isActive && styles.presetChipActive]}
                      onPress={() => setAddress(preset.value)}
                    >
                      <Ionicons
                        name={preset.label === 'Home' ? 'home-outline' : 'business-outline'}
                        size={13}
                        color={isActive ? PALETTE_SPEC.trust.primary : PALETTE_SPEC.text.secondary}
                      />
                      <Text style={[styles.presetText, isActive && styles.presetTextActive]}>
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Flat / House No., Building, Street"
                placeholderTextColor={PALETTE_SPEC.text.muted}
              />

              <Text style={styles.label}>Notes for your pro (optional)</Text>
              <TextInput
                style={[styles.input, styles.notesInput]}
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Gate instructions, issue details..."
                placeholderTextColor={PALETTE_SPEC.text.muted}
              />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimated total</Text>
                <Text style={styles.summaryValue}>${service.basePrice}</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.78}
                style={[styles.confirmBtn, isCtaDisabled && styles.confirmBtnDisabled]}
                onPress={handleConfirm}
                disabled={isCtaDisabled}
              >
                {submitting ? (
                  <ActivityIndicator color={PALETTE_SPEC.cta.disabledText} />
                ) : (
                  <Text
                    style={[
                      styles.confirmText,
                      isCtaDisabled && styles.confirmTextDisabled,
                    ]}
                  >
                    {ctaLabel}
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
    backgroundColor: 'rgba(18, 55, 82, 0.48)',
  },
  sheet: {
    backgroundColor: PALETTE_SPEC.bg.surface,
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
    backgroundColor: PALETTE_SPEC.border.subtle,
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
    color: PALETTE_SPEC.text.link,
    marginBottom: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  subtitle: {
    fontSize: 12,
    color: PALETTE_SPEC.text.secondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: PALETTE_SPEC.bg.muted,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    padding: 11,
    borderRadius: 10,
    marginBottom: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE_SPEC.danger.text,
    fontWeight: '500',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
    marginTop: 14,
    marginBottom: 8,
  },
  dateChip: {
    width: 66,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.canvas,
    marginRight: 8,
    alignItems: 'center',
  },
  dateChipActive: {
    borderColor: PALETTE_SPEC.trust.primary,
    backgroundColor: PALETTE_SPEC.trust.primary,
  },
  dateDay: {
    fontSize: 11,
    fontWeight: '500',
    color: PALETTE_SPEC.text.muted,
  },
  dateNum: {
    fontSize: 16,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
    marginVertical: 2,
  },
  dateMonth: {
    fontSize: 10,
    color: PALETTE_SPEC.text.muted,
  },
  dateTextActive: {
    color: PALETTE_SPEC.text.inversePrimary,
  },
  dateTextSecondaryActive: {
    color: PALETTE_SPEC.text.inverseSecondary,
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
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotChipActive: {
    borderColor: PALETTE_SPEC.trust.primary,
    backgroundColor: PALETTE_SPEC.trust.tint,
  },
  slotChipDisabled: {
    backgroundColor: PALETTE_SPEC.cta.disabledBg,
    borderColor: PALETTE_SPEC.cta.disabledBorder,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  slotTextActive: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
  },
  slotTextDisabled: {
    color: PALETTE_SPEC.cta.disabledText,
  },
  duplicateBadge: {
    marginTop: 4,
    backgroundColor: PALETTE_SPEC.status.PENDING.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.status.PENDING.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  duplicateBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: PALETTE_SPEC.status.PENDING.text,
  },
  pastBadgeText: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '500',
    color: PALETTE_SPEC.cta.disabledText,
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
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  presetChipActive: {
    borderColor: PALETTE_SPEC.trust.primary,
    backgroundColor: PALETTE_SPEC.trust.tint,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  presetTextActive: {
    color: PALETTE_SPEC.trust.primary,
  },
  input: {
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.input,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: PALETTE_SPEC.text.primary,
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
    borderTopColor: PALETTE_SPEC.border.subtle,
  },
  summaryLabel: {
    fontSize: 13,
    color: PALETTE_SPEC.text.secondary,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  confirmBtn: {
    backgroundColor: PALETTE_SPEC.cta.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  confirmBtnDisabled: {
    backgroundColor: PALETTE_SPEC.cta.disabledBg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.cta.disabledBorder,
  },
  confirmText: {
    color: PALETTE_SPEC.cta.text,
    fontSize: 15,
    fontWeight: '700',
  },
  confirmTextDisabled: {
    color: PALETTE_SPEC.cta.disabledText,
  },
});

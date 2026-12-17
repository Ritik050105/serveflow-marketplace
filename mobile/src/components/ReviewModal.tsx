import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import type { BookingItem } from '../lib/types';
import { COLORS } from '../theme/tokens';

interface ReviewModalProps {
  booking: BookingItem | null;
  token: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReviewModal({ booking, token, onClose, onSubmitted }: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!booking) return null;

  async function handleSubmit() {
    setError('');
    if (comment.trim().length < 3) {
      setError('Please write a short review (at least 3 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/bookings/${booking!.id}/review`, {
        method: 'POST',
        token,
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      setComment('');
      setRating(5);
      onSubmitted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={Boolean(booking)} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Rate this service</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.serviceName}>{booking.service.name}</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)} style={styles.starBtn}>
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={30}
                  color={star <= rating ? '#D97706' : '#D4D4D8'}
                />
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            value={comment}
            onChangeText={setComment}
            multiline
            placeholder="Share how punctual and thorough the service was..."
            placeholderTextColor={COLORS.textMuted}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Submit Review</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 22, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  serviceName: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 3,
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 12,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 18,
  },
  starBtn: {
    padding: 4,
  },
  input: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  submitBtn: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

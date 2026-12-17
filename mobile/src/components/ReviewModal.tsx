import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError } from '../lib/api';
import type { BookingItem } from '../lib/types';
import { PALETTE_SPEC } from '../theme/tokens';

const QUICK_PRAISE = ['Punctual', 'Clean work', 'Polite pro', 'Fair price'];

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

  const scaleAnims = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    if (booking) {
      setRating(5);
      setComment('');
      setError('');
      backdropOpacity.setValue(0);
      cardScale.setValue(0.92);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 24,
          bounciness: 6,
        }),
      ]).start();
    }
  }, [booking?.id, backdropOpacity, cardScale]);

  if (!booking) return null;

  const isCommentValid = comment.trim().length >= 3;
  const isDisabled = submitting || !isCommentValid;

  function selectStar(star: number) {
    setRating(star);
    Animated.sequence([
      Animated.spring(scaleAnims[star - 1], {
        toValue: 1.28,
        useNativeDriver: true,
        speed: 40,
      }),
      Animated.spring(scaleAnims[star - 1], {
        toValue: 1,
        useNativeDriver: true,
        speed: 30,
      }),
    ]).start();
  }

  function appendTag(tag: string) {
    setComment((prev) => {
      if (prev.toLowerCase().includes(tag.toLowerCase())) return prev;
      return prev.trim() ? `${prev.trim()}, ${tag}` : tag;
    });
  }

  async function handleSubmit() {
    setError('');
    if (!isCommentValid) {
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
    <Modal visible={Boolean(booking)} animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.keyboardRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View style={[styles.overlay, { opacity: backdropOpacity }]}>
          <Animated.View style={[styles.card, { transform: [{ scale: cardScale }] }]}>
            <View style={styles.header}>
              <Text style={styles.title}>Rate this service</Text>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={onClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color={PALETTE_SPEC.text.secondary} />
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
                <TouchableOpacity
                  key={star}
                  activeOpacity={0.78}
                  onPress={() => selectStar(star)}
                  style={styles.starBtn}
                >
                  <Animated.View style={{ transform: [{ scale: scaleAnims[star - 1] }] }}>
                    <Ionicons
                      name={star <= rating ? 'star' : 'star-outline'}
                      size={32}
                      color={star <= rating ? PALETTE_SPEC.star : PALETTE_SPEC.border.subtle}
                    />
                  </Animated.View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.tagsRow}>
              {QUICK_PRAISE.map((tag) => (
                <TouchableOpacity
                  key={tag}
                  activeOpacity={0.78}
                  onPress={() => appendTag(tag)}
                  style={styles.tagChip}
                >
                  <Text style={styles.tagText}>+ {tag}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              value={comment}
              onChangeText={setComment}
              multiline
              placeholder="Share how punctual and thorough the service was..."
              placeholderTextColor={PALETTE_SPEC.text.muted}
            />

            {!isCommentValid && (
              <Text style={styles.hintText}>Add at least 3 characters or tap a quick tag</Text>
            )}

            <TouchableOpacity
              activeOpacity={0.78}
              style={[styles.submitBtn, isDisabled && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isDisabled}
            >
              {submitting ? (
                <ActivityIndicator color={PALETTE_SPEC.cta.disabledText} />
              ) : (
                <Text style={[styles.submitText, isDisabled && styles.submitTextDisabled]}>
                  Submit Review
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 55, 82, 0.48)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: PALETTE_SPEC.text.primary,
  },
  serviceName: {
    fontSize: 12,
    color: PALETTE_SPEC.text.link,
    fontWeight: '600',
    marginTop: 3,
  },
  errorBox: {
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    color: PALETTE_SPEC.danger.text,
    fontSize: 12,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
    marginBottom: 12,
  },
  starBtn: {
    padding: 4,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 14,
  },
  tagChip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.canvas,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  input: {
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.input,
    borderRadius: 10,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 13,
    color: PALETTE_SPEC.text.primary,
  },
  hintText: {
    fontSize: 11,
    color: PALETTE_SPEC.text.muted,
    marginTop: 6,
  },
  submitBtn: {
    backgroundColor: PALETTE_SPEC.cta.primary,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 14,
  },
  submitBtnDisabled: {
    backgroundColor: PALETTE_SPEC.cta.disabledBg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.cta.disabledBorder,
  },
  submitText: {
    color: PALETTE_SPEC.cta.text,
    fontSize: 14,
    fontWeight: '700',
  },
  submitTextDisabled: {
    color: PALETTE_SPEC.cta.disabledText,
  },
});

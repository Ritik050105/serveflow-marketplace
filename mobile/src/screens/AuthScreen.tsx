import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch, ApiError, saveSession } from '../lib/api';
import type { User } from '../lib/types';
import { MobileBrandLogo } from '../components/BrandLogo';
import { PALETTE_SPEC } from '../theme/tokens';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthScreenProps {
  onAuthenticated: (token: string, user: User) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'CUSTOMER' | 'PROVIDER'>('CUSTOMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function switchMode(nextMode: 'login' | 'register') {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(nextMode);
    setError('');
  }

  function switchRole(nextRole: 'CUSTOMER' | 'PROVIDER') {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setRole(nextRole);
    setError('');
  }

  async function handleSubmit() {
    setError('');
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email: trimmedEmail, password }
          : {
              name: name.trim(),
              email: trimmedEmail,
              password,
              phone: phone.trim() || undefined,
              role,
              specialty: role === 'PROVIDER' && specialty.trim() ? specialty.trim() : undefined,
            };

      const data = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data.user.role === 'ADMIN') {
        setError('Administrator accounts sign in through the web operations console.');
        setLoading(false);
        return;
      }

      await saveSession(data.token, data.user);
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach server. Make sure the backend is running.',
      );
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoRole: 'CUSTOMER' | 'PROVIDER') {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode('login');
    setError('');
    setEmail(demoRole === 'CUSTOMER' ? 'customer@demo.com' : 'provider@demo.com');
    setPassword('Password123!');
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Subtle Warm Hearth & Maritime Trust ambient shapes */}
      <View pointerEvents="none" style={styles.ambientLayer}>
        <View style={styles.shapeCopperOrb} />
        <View style={styles.shapeNavyArc} />
        <View style={styles.shapeNavyDiamond} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandWrap}>
          <MobileBrandLogo
            size="lg"
            showSubtitle
            subtitle="Home services, verified & scheduled"
          />
        </View>

        <View style={styles.card}>
          <View style={styles.modeTabs}>
            <TouchableOpacity
              activeOpacity={0.78}
              style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
              onPress={() => switchMode('login')}
            >
              <Text style={[styles.modeTabText, mode === 'login' && styles.modeTabTextActive]}>
                Sign in
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.78}
              style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
              onPress={() => switchMode('register')}
            >
              <Text style={[styles.modeTabText, mode === 'register' && styles.modeTabTextActive]}>
                Create account
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={PALETTE_SPEC.danger.text} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {mode === 'register' && (
            <>
              <Text style={styles.label}>Account type</Text>
              <View style={styles.roleRow}>
                {(['CUSTOMER', 'PROVIDER'] as const).map((r) => {
                  const selected = role === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      activeOpacity={0.78}
                      style={[styles.roleChip, selected && styles.roleChipActive]}
                      onPress={() => switchRole(r)}
                    >
                      <Ionicons
                        name={r === 'CUSTOMER' ? 'person-outline' : 'briefcase-outline'}
                        size={15}
                        color={selected ? PALETTE_SPEC.trust.primary : PALETTE_SPEC.text.secondary}
                      />
                      <Text style={[styles.roleChipText, selected && styles.roleChipTextActive]}>
                        {r === 'CUSTOMER' ? 'Customer' : 'Service Pro'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {role === 'PROVIDER' && (
                <View style={styles.noticeBanner}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={16}
                    color={PALETTE_SPEC.status.PENDING.text}
                  />
                  <Text style={styles.noticeText}>
                    New provider accounts require Admin approval before accepting jobs.
                  </Text>
                </View>
              )}

              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Aarav Sharma"
                placeholderTextColor={PALETTE_SPEC.text.muted}
              />
            </>
          )}

          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            placeholderTextColor={PALETTE_SPEC.text.muted}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              placeholder="Minimum 6 characters"
              placeholderTextColor={PALETTE_SPEC.text.muted}
            />
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.eyeBtn}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={PALETTE_SPEC.text.secondary}
              />
            </TouchableOpacity>
          </View>

          {mode === 'register' && (
            <>
              <Text style={styles.label}>Phone (optional)</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+1-555-0199"
                placeholderTextColor={PALETTE_SPEC.text.muted}
              />
              {role === 'PROVIDER' && (
                <>
                  <Text style={styles.label}>Primary trade / specialty</Text>
                  <TextInput
                    style={styles.input}
                    value={specialty}
                    onChangeText={setSpecialty}
                    placeholder="e.g., Plumbing & AC Repair"
                    placeholderTextColor={PALETTE_SPEC.text.muted}
                  />
                </>
              )}
            </>
          )}

          <TouchableOpacity
            activeOpacity={0.78}
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={PALETTE_SPEC.cta.disabledText} />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Continue' : 'Create account'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.demoFooter}>
          <Text style={styles.demoHint}>Quick demo fill:</Text>
          <TouchableOpacity activeOpacity={0.78} onPress={() => fillDemo('CUSTOMER')}>
            <Text style={styles.demoLink}>Customer</Text>
          </TouchableOpacity>
          <Text style={styles.demoDot}>·</Text>
          <TouchableOpacity activeOpacity={0.78} onPress={() => fillDemo('PROVIDER')}>
            <Text style={styles.demoLink}>Provider</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  ambientLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  shapeCopperOrb: {
    position: 'absolute',
    top: -72,
    right: -48,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(194, 72, 27, 0.08)',
  },
  shapeNavyArc: {
    position: 'absolute',
    top: 36,
    left: -56,
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 55, 82, 0.07)',
  },
  shapeNavyDiamond: {
    position: 'absolute',
    top: 118,
    right: 26,
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(18, 55, 82, 0.12)',
    transform: [{ rotate: '24deg' }],
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandWrap: {
    marginBottom: 22,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
    shadowColor: PALETTE_SPEC.trust.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: PALETTE_SPEC.bg.muted,
    borderRadius: 11,
    padding: 3,
    marginBottom: 14,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 8,
  },
  modeTabActive: {
    backgroundColor: PALETTE_SPEC.bg.surface,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.subtle,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  modeTabTextActive: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PALETTE_SPEC.danger.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.danger.border,
    padding: 11,
    borderRadius: 10,
    marginBottom: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE_SPEC.danger.text,
    fontWeight: '500',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PALETTE_SPEC.status.PENDING.bg,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.status.PENDING.border,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: PALETTE_SPEC.status.PENDING.text,
    fontWeight: '500',
    lineHeight: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
    marginBottom: 6,
    marginTop: 10,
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
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE_SPEC.bg.canvas,
    borderWidth: 1,
    borderColor: PALETTE_SPEC.border.input,
    borderRadius: 10,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: PALETTE_SPEC.text.primary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: PALETTE_SPEC.border.subtle,
    backgroundColor: PALETTE_SPEC.bg.canvas,
  },
  roleChipActive: {
    borderColor: PALETTE_SPEC.trust.primary,
    backgroundColor: PALETTE_SPEC.trust.tint,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: PALETTE_SPEC.text.secondary,
  },
  roleChipTextActive: {
    color: PALETTE_SPEC.trust.primary,
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: PALETTE_SPEC.cta.primary,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 18,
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
  demoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  demoHint: {
    fontSize: 12,
    color: PALETTE_SPEC.text.muted,
  },
  demoLink: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE_SPEC.text.link,
  },
  demoDot: {
    fontSize: 12,
    color: PALETTE_SPEC.text.muted,
  },
});

export const PALETTE_SPEC = {
  bg: {
    canvas: '#F6F8FA',
    surface: '#FFFFFF',
    muted: '#EEF2F6',
    hover: '#E2E8F0',
  },
  border: {
    subtle: '#DCE3EC',
    input: '#8A99AD',
    inverse: '#165C54',
  },
  text: {
    primary: '#0F172A',
    secondary: '#334155',
    muted: '#526071',
    link: '#0E6BA8',
    inversePrimary: '#F8FAFC',
    inverseSecondary: '#CBD5E1',
  },
  trust: {
    primary: '#0B3B36',
    hover: '#082D29',
    active: '#05201D',
    tint: '#E6F4F1',
    tintActive: '#CDE9E2',
    border: '#A7D7CE',
  },
  cta: {
    primary: '#D94E1F',
    hover: '#B83E15',
    active: '#9A320E',
    text: '#FFFFFF',
    disabledBg: '#E2E8F0',
    disabledBorder: '#CBD5E1',
    disabledText: '#64748B',
  },
  danger: {
    text: '#BE123C',
    bg: '#FFF1F2',
    border: '#FDA4AF',
  },
  star: '#D97706',
  brand: {
    lightHouse: '#0B3B36',
    lightSpark: '#C2481B',
    darkHouse: '#FFFFFF',
    darkSpark: '#E06D4B',
  },
  status: {
    PENDING: {
      bg: '#FEF3C7',
      text: '#92400E',
      border: '#FDE68A',
      dot: '#D97706',
    },
    ACCEPTED: {
      bg: '#E0F2FE',
      text: '#075985',
      border: '#BAE6FD',
      dot: '#0284C7',
    },
    IN_PROGRESS: {
      bg: '#EDE9FE',
      text: '#5B21B6',
      border: '#DDD6FE',
      dot: '#7C3AED',
    },
    COMPLETED: {
      bg: '#DCFCE7',
      text: '#166534',
      border: '#BBF7D0',
      dot: '#16A34A',
    },
    APPROVED: {
      bg: '#CCFBF1',
      text: '#115E59',
      border: '#5EEAD4',
      dot: '#0D9488',
    },
    CANCELLED: {
      bg: '#E6E1D9',
      text: '#4A443D',
      border: '#C7C0B5',
      dot: '#78716C',
    },
    SUSPENDED: {
      bg: '#FFF1F2',
      text: '#BE123C',
      border: '#FDA4AF',
      dot: '#E11D48',
    },
  },
  trades: {
    cleaning: { fg: '#0E7490', bg: '#ECFEFF' },
    plumbing: { fg: '#154E8A', bg: '#E8F2FC' },
    electrical: { fg: '#9A4D06', bg: '#FEF4E2' },
    acRepair: { fg: '#3730A3', bg: '#EEF2FF' },
    carpentry: { fg: '#7C3D18', bg: '#F6EDE4' },
    default: { fg: '#524B43', bg: '#F2EDE4' },
  },
} as const;

export const COLORS = {
  navy: PALETTE_SPEC.trust.primary,
  navyHover: PALETTE_SPEC.trust.hover,
  navyActive: PALETTE_SPEC.trust.active,
  trustTint: PALETTE_SPEC.trust.tint,
  trustTintActive: PALETTE_SPEC.trust.tintActive,
  trustBorder: PALETTE_SPEC.trust.border,
  cta: PALETTE_SPEC.cta.primary,
  ctaHover: PALETTE_SPEC.cta.hover,
  ctaActive: PALETTE_SPEC.cta.active,
  ctaText: PALETTE_SPEC.cta.text,
  ctaDisabledBg: PALETTE_SPEC.cta.disabledBg,
  ctaDisabledBorder: PALETTE_SPEC.cta.disabledBorder,
  ctaDisabledText: PALETTE_SPEC.cta.disabledText,
  star: PALETTE_SPEC.star,
  background: PALETTE_SPEC.bg.canvas,
  surface: PALETTE_SPEC.bg.surface,
  surfaceMuted: PALETTE_SPEC.bg.muted,
  surfaceHover: PALETTE_SPEC.bg.hover,
  border: PALETTE_SPEC.border.subtle,
  borderInput: PALETTE_SPEC.border.input,
  borderInverse: PALETTE_SPEC.border.inverse,
  textPrimary: PALETTE_SPEC.text.primary,
  textSecondary: PALETTE_SPEC.text.secondary,
  textMuted: PALETTE_SPEC.text.muted,
  textLink: PALETTE_SPEC.text.link,
  textInversePrimary: PALETTE_SPEC.text.inversePrimary,
  textInverseSecondary: PALETTE_SPEC.text.inverseSecondary,
  successBg: PALETTE_SPEC.status.COMPLETED.bg,
  successText: PALETTE_SPEC.status.COMPLETED.text,
  successBorder: PALETTE_SPEC.status.COMPLETED.border,
  successSolid: PALETTE_SPEC.status.COMPLETED.dot,
  warningBg: PALETTE_SPEC.status.PENDING.bg,
  warningText: PALETTE_SPEC.status.PENDING.text,
  warningBorder: PALETTE_SPEC.status.PENDING.border,
  infoBg: PALETTE_SPEC.status.ACCEPTED.bg,
  infoText: PALETTE_SPEC.status.ACCEPTED.text,
  infoBorder: PALETTE_SPEC.status.ACCEPTED.border,
  dangerBg: PALETTE_SPEC.danger.bg,
  dangerText: PALETTE_SPEC.danger.text,
  dangerBorder: PALETTE_SPEC.danger.border,
} as const;

export function getCategoryVisual(category: string): {
  icon: 'home-outline' | 'water-outline' | 'flash-outline' | 'snow-outline' | 'hammer-outline' | 'construct-outline';
  bg: string;
  fg: string;
} {
  const key = category.toLowerCase();
  if (key.includes('clean')) {
    return { icon: 'home-outline', ...PALETTE_SPEC.trades.cleaning };
  }
  if (key.includes('plumb')) {
    return { icon: 'water-outline', ...PALETTE_SPEC.trades.plumbing };
  }
  if (key.includes('electr')) {
    return { icon: 'flash-outline', ...PALETTE_SPEC.trades.electrical };
  }
  if (key.includes('ac') || key.includes('cool')) {
    return { icon: 'snow-outline', ...PALETTE_SPEC.trades.acRepair };
  }
  if (key.includes('carp')) {
    return { icon: 'hammer-outline', ...PALETTE_SPEC.trades.carpentry };
  }
  return { icon: 'construct-outline', ...PALETTE_SPEC.trades.default };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? 's' : ''}`;
}

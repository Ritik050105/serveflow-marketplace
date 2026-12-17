export const PALETTE_SPEC = {
  bg: {
    canvas: '#FAF7F2',
    surface: '#FFFFFF',
    muted: '#F2EDE4',
    hover: '#EAE2D6',
  },
  border: {
    subtle: '#E2DAD0',
    input: '#8C8275',
    inverse: '#275170',
  },
  text: {
    primary: '#1E1B18',
    secondary: '#524B43',
    muted: '#685F55',
    link: '#155480',
    inversePrimary: '#FAF7F2',
    inverseSecondary: '#EDE8E0',
  },
  trust: {
    primary: '#123752',
    hover: '#0D293E',
    active: '#091E2E',
    tint: '#EAF3F8',
    tintActive: '#D5E7F2',
    border: '#B8D4E6',
  },
  cta: {
    primary: '#C2481B',
    hover: '#A43912',
    active: '#8A2E0C',
    text: '#FFFFFF',
    disabledBg: '#EAE5DD',
    disabledBorder: '#D6CFC5',
    disabledText: '#6E655C',
  },
  danger: {
    text: '#BE123C',
    bg: '#FFF1F2',
    border: '#FDA4AF',
  },
  star: '#B45309',
  brand: {
    lightHouse: '#123752',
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

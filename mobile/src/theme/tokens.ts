export const PALETTE_SPEC = {
  bg: {
    canvas: '#F9F8F6',
    surface: '#FFFFFF',
    muted: '#EFECE9',
    disabled: '#E8E4DF',
    hover: '#E3DFDA',
  },
  border: {
    subtle: '#DBD6D0',
    input: '#797279',
    inverse: '#4B2748',
  },
  text: {
    primary: '#171317',
    secondary: '#473F47',
    muted: '#625A62',
    link: '#1834D9',
    inversePrimary: '#F9F8F6',
    inverseSecondary: '#D8C7D6',
  },
  trust: {
    primary: '#2A1228',
    hover: '#1F0C1E',
    active: '#170816',
    tint: '#F4EDF3',
    tintActive: '#EAE0E9',
    border: '#CDB8CB',
  },
  cta: {
    primary: '#2244FF',
    hover: '#1834D9',
    active: '#1228B3',
    tint: '#ECEFFF',
    border: '#BFCBFF',
    text: '#FFFFFF',
    disabledBg: '#E8E4DF',
    disabledBorder: '#DBD6D0',
    disabledText: '#625A62',
  },
  accent: {
    brassLightText: '#854D0E',
    brassWash: '#FEF6E6',
    brassBorder: '#EAD09C',
    brassStarLight: '#A86207',
    brassDarkSpark: '#F5BE3B',
  },
  danger: {
    primary: '#C2183A',
    hover: '#9E112E',
    active: '#7D0C23',
    text: '#C2183A',
    bg: '#FFF0F3',
    border: '#F5C2CD',
  },
  star: '#A86207',
  starDarkSurface: '#F5BE3B',
  brand: {
    lightLeftPillar: '#2A1228',
    lightRightPillar: '#171317',
    lightKeystone: '#2244FF',
    darkLeftPillar: '#F9F8F6',
    darkRightPillar: '#D8C7D6',
    darkKeystone: '#F5BE3B',
  },
  charts: ['#2A1228', '#2244FF', '#0E7C6B', '#D9531E', '#9E6300', '#7A3E8C'],
  status: {
    PENDING: {
      bg: '#FEF6E6',
      text: '#854D0E',
      border: '#EAD09C',
      dot: '#A86207',
    },
    ACCEPTED: {
      bg: '#ECEFFF',
      text: '#1834D9',
      border: '#BFCBFF',
      dot: '#2244FF',
    },
    IN_PROGRESS: {
      bg: '#F4EAF8',
      text: '#6B2D7A',
      border: '#DBC1E3',
      dot: '#7A3E8C',
    },
    COMPLETED: {
      bg: '#F4EDF3',
      text: '#2A1228',
      border: '#CDB8CB',
      dot: '#2A1228',
    },
    APPROVED: {
      bg: '#E9F5F1',
      text: '#0F5C48',
      border: '#B5DBD0',
      dot: '#0E7C6B',
    },
    CANCELLED: {
      bg: '#EFECE9',
      text: '#473F47',
      border: '#DBD6D0',
      dot: '#625A62',
    },
    SUSPENDED: {
      bg: '#FFF0F3',
      text: '#C2183A',
      border: '#F5C2CD',
      dot: '#C2183A',
    },
  },
  trades: {
    cleaning: { fg: '#0F5C48', bg: '#E9F5F1' },
    plumbing: { fg: '#1834D9', bg: '#ECEFFF' },
    electrical: { fg: '#854D0E', bg: '#FEF6E6' },
    acRepair: { fg: '#6B2D7A', bg: '#F4EAF8' },
    carpentry: { fg: '#9A3412', bg: '#FCEEE8' },
    default: { fg: '#473F47', bg: '#EFECE9' },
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
  card: PALETTE_SPEC.bg.surface,
  primary: PALETTE_SPEC.trust.primary,
  primaryDark: PALETTE_SPEC.trust.hover,
  accent: PALETTE_SPEC.cta.primary,
  text: PALETTE_SPEC.text.primary,
  textSecondary: PALETTE_SPEC.text.secondary,
  textMuted: PALETTE_SPEC.text.muted,
  border: PALETTE_SPEC.border.subtle,
  success: PALETTE_SPEC.status.APPROVED.dot,
  successBg: PALETTE_SPEC.status.APPROVED.bg,
  warning: PALETTE_SPEC.status.PENDING.dot,
  warningBg: PALETTE_SPEC.status.PENDING.bg,
  danger: PALETTE_SPEC.danger.text,
  dangerBg: PALETTE_SPEC.danger.bg,
} as const;

export function getCategoryVisual(category: string): {
  icon: 'sparkles' | 'water' | 'flash' | 'snow' | 'hammer' | 'construct';
  fg: string;
  bg: string;
} {
  const key = category.trim().toLowerCase();
  if (key.includes('clean')) {
    return { icon: 'sparkles', ...PALETTE_SPEC.trades.cleaning };
  }
  if (key.includes('plumb')) {
    return { icon: 'water', ...PALETTE_SPEC.trades.plumbing };
  }
  if (key.includes('electr')) {
    return { icon: 'flash', ...PALETTE_SPEC.trades.electrical };
  }
  if (key.includes('ac')) {
    return { icon: 'snow', ...PALETTE_SPEC.trades.acRepair };
  }
  if (key.includes('carp')) {
    return { icon: 'hammer', ...PALETTE_SPEC.trades.carpentry };
  }
  return { icon: 'construct', ...PALETTE_SPEC.trades.default };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}

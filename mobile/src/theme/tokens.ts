export const PALETTE_SPEC = {
  bg: {
    canvas: '#FAF8F4',
    surface: '#FFFFFF',
    muted: '#F1EDE5',
    disabled: '#EAE5DC',
    hover: '#E6E0D5',
  },
  border: {
    subtle: '#DDD6CA',
    input: '#857D71',
    inverse: '#2A5242',
  },
  text: {
    primary: '#1C1A17',
    secondary: '#4A453E',
    muted: '#665F56',
    link: '#1E4D3B',
    inversePrimary: '#FAF8F4',
    inverseSecondary: '#C8D6CE',
  },
  trust: {
    primary: '#173328',
    hover: '#10241C',
    active: '#0B1A14',
    tint: '#E9F0EC',
    tintActive: '#DAE6DF',
    border: '#B8CCC1',
  },
  cta: {
    primary: '#C23B1D',
    hover: '#A82F15',
    active: '#8E2610',
    tint: '#FCECE8',
    border: '#EBB8AC',
    text: '#FFFFFF',
    disabledBg: '#EAE5DC',
    disabledBorder: '#DDD6CA',
    disabledText: '#665F56',
  },
  accent: {
    brassLightText: '#8C5A08',
    brassWash: '#FBF3E0',
    brassBorder: '#E8D3A1',
    brassStarLight: '#B5780C',
    brassDarkSpark: '#E0A334',
  },
  danger: {
    primary: '#A61C2B',
    hover: '#8B1522',
    active: '#70101B',
    text: '#A61C2B',
    bg: '#FDECEF',
    border: '#F3C2C9',
  },
  star: '#B5780C',
  starDarkSurface: '#E0A334',
  brand: {
    lightLeftPillar: '#173328',
    lightRightPillar: '#1C1A17',
    lightKeystone: '#C23B1D',
    darkLeftPillar: '#FAF8F4',
    darkRightPillar: '#E6E0D5',
    darkKeystone: '#E0A334',
  },
  charts: ['#173328', '#C23B1D', '#21568A', '#9E6610', '#6E3B63', '#4A8C6F'],
  status: {
    PENDING: {
      bg: '#FBF3E0',
      text: '#8C5A08',
      border: '#E8D3A1',
      dot: '#B5780C',
    },
    ACCEPTED: {
      bg: '#E8F0F8',
      text: '#21568A',
      border: '#BCD0E6',
      dot: '#21568A',
    },
    IN_PROGRESS: {
      bg: '#F3EDF2',
      text: '#6E3B63',
      border: '#D8C3D3',
      dot: '#6E3B63',
    },
    COMPLETED: {
      bg: '#E9F0EC',
      text: '#173328',
      border: '#B8CCC1',
      dot: '#1E4D3B',
    },
    APPROVED: {
      bg: '#E5F2EB',
      text: '#1E4D3B',
      border: '#B2D1C1',
      dot: '#1E4D3B',
    },
    CANCELLED: {
      bg: '#F1EDE5',
      text: '#4A453E',
      border: '#DDD6CA',
      dot: '#665F56',
    },
    SUSPENDED: {
      bg: '#FDECEF',
      text: '#A61C2B',
      border: '#F3C2C9',
      dot: '#A61C2B',
    },
  },
  trades: {
    cleaning: { fg: '#1E4D3B', bg: '#E9F0EC' },
    plumbing: { fg: '#21568A', bg: '#E8F0F8' },
    electrical: { fg: '#8C5A08', bg: '#FBF3E0' },
    acRepair: { fg: '#6E3B63', bg: '#F3EDF2' },
    carpentry: { fg: '#8E2610', bg: '#FCECE8' },
    default: { fg: '#4A453E', bg: '#F1EDE5' },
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

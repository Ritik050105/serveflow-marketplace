export const COLORS = {
  obsidian: '#0F172A',
  primary: '#0D9488',
  primaryBright: '#2DD4BF',
  primarySoft: '#F0FDFA',
  primaryBorder: '#99F6E4',
  amber: '#D97706',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  successBg: '#ECFDF5',
  successText: '#047857',
  warningBg: '#FFFBEB',
  warningText: '#B45309',
  infoBg: '#F0F9FF',
  infoText: '#0369A1',
  dangerBg: '#FFF1F2',
  dangerText: '#BE123C',
} as const;

export function getCategoryVisual(category: string): {
  icon: 'home-outline' | 'water-outline' | 'flash-outline' | 'snow-outline' | 'hammer-outline' | 'construct-outline';
  bg: string;
  fg: string;
} {
  const key = category.toLowerCase();
  if (key.includes('clean')) {
    return { icon: 'home-outline', bg: '#F0FDFA', fg: '#0D9488' };
  }
  if (key.includes('plumb')) {
    return { icon: 'water-outline', bg: '#EFF6FF', fg: '#1D4ED8' };
  }
  if (key.includes('electr')) {
    return { icon: 'flash-outline', bg: '#FFFBEB', fg: '#D97706' };
  }
  if (key.includes('ac') || key.includes('cool')) {
    return { icon: 'snow-outline', bg: '#F0F9FF', fg: '#0369A1' };
  }
  if (key.includes('carp')) {
    return { icon: 'hammer-outline', bg: '#FFF7ED', fg: '#C2410C' };
  }
  return { icon: 'construct-outline', bg: '#F1F5F9', fg: '#334155' };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? 's' : ''}`;
}

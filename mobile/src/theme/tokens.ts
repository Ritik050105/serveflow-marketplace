export const COLORS = {
  obsidian: '#141416',
  primary: '#0F766E',
  primarySoft: '#F0FDFA',
  primaryBorder: '#99F6E4',
  background: '#F7F6F2',
  surface: '#FFFFFF',
  surfaceMuted: '#FAF9F6',
  border: '#E7E5DF',
  textPrimary: '#18181B',
  textSecondary: '#52525B',
  textMuted: '#8E8E93',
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
    return { icon: 'home-outline', bg: '#F0FDFA', fg: '#0F766E' };
  }
  if (key.includes('plumb')) {
    return { icon: 'water-outline', bg: '#EFF6FF', fg: '#1D4ED8' };
  }
  if (key.includes('electr')) {
    return { icon: 'flash-outline', bg: '#FEFCE8', fg: '#A16207' };
  }
  if (key.includes('ac') || key.includes('cool')) {
    return { icon: 'snow-outline', bg: '#F0F9FF', fg: '#0369A1' };
  }
  if (key.includes('carp')) {
    return { icon: 'hammer-outline', bg: '#FFF7ED', fg: '#C2410C' };
  }
  return { icon: 'construct-outline', bg: '#F4F4F5', fg: '#3F3F46' };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? 's' : ''}`;
}

export const CONSENT_COOKIE_NAME = 'mender_cookie_consent';
export const UI_PREFS_COOKIE_NAME = 'mender_ui_prefs';
export const THEME_LOCAL_KEY = 'mender_theme_mode';
export const PREFS_CHANGED_EVENT = 'mender-prefs-changed';

export type MenderTheme = 'alabaster' | 'midnight' | 'blueprint';

export interface CookieConsentState {
  v: 1;
  essential: true;
  functional: boolean;
  analytics: boolean;
  updatedAt: string;
}

export interface UiPrefsState {
  reducedMotion: boolean;
  quality3d: 'standard' | 'lightweight';
  theme: MenderTheme;
}

export const THEME_OPTIONS: Array<{
  id: MenderTheme;
  label: string;
  tagline: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'alabaster',
    label: 'Alabaster Daylight',
    tagline: 'Warm gallery chalk, Deep Aubergine, Cobalt',
    swatches: ['#F9F8F6', '#2A1228', '#2244FF'],
  },
  {
    id: 'midnight',
    label: 'Midnight Aubergine',
    tagline: 'Low-glare dark mode with Solar Gold highlights',
    swatches: ['#120813', '#2A1228', '#F5BE3B'],
  },
  {
    id: 'blueprint',
    label: 'Blueprint Studio',
    tagline: 'Cool architectural drafting slate & Cobalt ink',
    swatches: ['#EFF3FA', '#162447', '#2244FF'],
  },
];

function readBrowserCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

function writeBrowserCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return;
  const secureAttr =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureAttr}`;
}

export function getCookieConsent(): CookieConsentState | null {
  const raw = readBrowserCookie(CONSENT_COOKIE_NAME);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (parsed && parsed.v === 1) {
      return {
        v: 1,
        essential: true,
        functional: Boolean(parsed.functional),
        analytics: Boolean(parsed.analytics),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(
  prefs: Pick<CookieConsentState, 'functional' | 'analytics'>,
): CookieConsentState {
  const state: CookieConsentState = {
    v: 1,
    essential: true,
    functional: prefs.functional,
    analytics: prefs.analytics,
    updatedAt: new Date().toISOString(),
  };
  writeBrowserCookie(CONSENT_COOKIE_NAME, JSON.stringify(state), 180 * 24 * 60 * 60);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
  }
  return state;
}

function normalizeTheme(raw: unknown): MenderTheme {
  if (raw === 'midnight' || raw === 'blueprint' || raw === 'alabaster') return raw;
  return 'alabaster';
}

export function applyDocumentPreferences(prefs: UiPrefsState): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = prefs.theme;
  document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
}

export function getUiPrefs(): UiPrefsState {
  const defaults: UiPrefsState = { reducedMotion: false, quality3d: 'standard', theme: 'alabaster' };
  const raw = readBrowserCookie(UI_PREFS_COOKIE_NAME);
  let fallbackTheme: MenderTheme = 'alabaster';
  if (typeof window !== 'undefined') {
    fallbackTheme = normalizeTheme(window.localStorage.getItem(THEME_LOCAL_KEY));
  }
  if (!raw) return { ...defaults, theme: fallbackTheme };
  try {
    const parsed = JSON.parse(raw) as Partial<UiPrefsState>;
    return {
      reducedMotion: Boolean(parsed.reducedMotion),
      quality3d: parsed.quality3d === 'lightweight' ? 'lightweight' : 'standard',
      theme: parsed.theme ? normalizeTheme(parsed.theme) : fallbackTheme,
    };
  } catch {
    return { ...defaults, theme: fallbackTheme };
  }
}

export function saveUiPrefs(next: UiPrefsState): void {
  const consent = getCookieConsent();
  if (consent && !consent.functional) {
    saveCookieConsent({ functional: true, analytics: consent.analytics });
  }
  writeBrowserCookie(UI_PREFS_COOKIE_NAME, JSON.stringify(next), 90 * 24 * 60 * 60);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(THEME_LOCAL_KEY, next.theme);
  }
  applyDocumentPreferences(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
  }
}

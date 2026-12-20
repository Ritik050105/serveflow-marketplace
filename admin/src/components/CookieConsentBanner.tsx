'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2, Cookie, Lock, SlidersHorizontal, X } from 'lucide-react';
import {
  getCookieConsent,
  PREFS_CHANGED_EVENT,
  saveCookieConsent,
} from '@/lib/consent';

export function CookieConsentBanner() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [functional, setFunctional] = useState(true);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    setMounted(true);
    const existing = getCookieConsent();
    if (!existing) {
      setVisible(true);
    } else {
      setFunctional(existing.functional);
      setAnalytics(existing.analytics);
    }

    function openManager() {
      const latest = getCookieConsent();
      if (latest) {
        setFunctional(latest.functional);
        setAnalytics(latest.analytics);
      }
      setPrefsOpen(true);
    }

    window.addEventListener('mender-open-cookie-prefs', openManager);
    return () => window.removeEventListener('mender-open-cookie-prefs', openManager);
  }, []);

  function acceptAll() {
    saveCookieConsent({ functional: true, analytics: true });
    setFunctional(true);
    setAnalytics(true);
    setVisible(false);
    setPrefsOpen(false);
  }

  function essentialOnly() {
    saveCookieConsent({ functional: false, analytics: false });
    setFunctional(false);
    setAnalytics(false);
    setVisible(false);
    setPrefsOpen(false);
  }

  function saveCustom() {
    saveCookieConsent({ functional, analytics });
    setVisible(false);
    setPrefsOpen(false);
    window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
  }

  if (!mounted) return null;

  return (
    <>
      {visible && !prefsOpen && (
        <div
          role="dialog"
          aria-label="Cookie and security preferences"
          className="glass-panel animate-slide-down fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#DBD6D0] p-4 shadow-xl"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2A1228] text-[#F5BE3B]">
              <Cookie className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#171317]">Encrypted Session &amp; Cookies</p>
                <button
                  type="button"
                  onClick={essentialOnly}
                  aria-label="Dismiss cookie notice with essential cookies only"
                  className="rounded-md p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#473F47]">
                Mender uses <code className="font-mono-num font-semibold text-[#2A1228]">HttpOnly</code>{' '}
                AES-256-GCM session &amp; CSRF security cookies. Zero third-party ad trackers.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={acceptAll}
                  className="btn-press btn-sheen rounded-lg bg-[#2244FF] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1834D9]"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={essentialOnly}
                  className="btn-press rounded-lg border border-[#DBD6D0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#171317] hover:bg-[#EFECE9]"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={() => setPrefsOpen(true)}
                  className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold text-[#1834D9] hover:text-[#2A1228]"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Customize
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {prefsOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#170816]/55 p-3 sm:p-4"
          onClick={() => setPrefsOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Manage cookie preferences"
            onClick={(e) => e.stopPropagation()}
            className="animate-scale-in my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DBD6D0] bg-white p-5 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
          >
            <div className="flex items-start justify-between border-b border-[#DBD6D0] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A1228] text-[#F5BE3B]">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#171317]">Cookie Preferences</h2>
                  <p className="text-[11px] text-[#625A62]">
                    Transparent browser storage &amp; session security
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label="Close cookie preferences"
                className="rounded-lg p-1 text-[#625A62] hover:bg-[#EFECE9] hover:text-[#171317]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-[#B5DBD0] bg-[#E9F5F1]/65 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#171317]">Strictly Necessary Security Cookies</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F5C48]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Always Active
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#473F47]">
                  Powers <code className="font-mono-num">mender_session</code> (AES-256-GCM{' '}
                  <code className="font-mono-num">HttpOnly</code> auth),{' '}
                  <code className="font-mono-num">mender_csrf</code> timing-safe anti-CSRF verification,
                  and <code className="font-mono-num">mender_cookie_consent</code>.
                </p>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3.5 hover:border-[#2A1228]">
                <div>
                  <p className="font-bold text-[#171317]">Functional UI &amp; 3D Preferences</p>
                  <p className="mt-0.5 text-[11px] text-[#473F47]">
                    Remembers reduced-motion mode and Blender 3D quality tier in{' '}
                    <code className="font-mono-num">mender_ui_prefs</code>.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(e) => setFunctional(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#2244FF]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#DBD6D0] bg-[#F9F8F6] p-3.5 hover:border-[#2A1228]">
                <div>
                  <p className="font-bold text-[#171317]">Anonymous Diagnostic Telemetry</p>
                  <p className="mt-0.5 text-[11px] text-[#473F47]">
                    Local WebGL/route latency checks without advertising profiles.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#2244FF]"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#DBD6D0] pt-4">
              <Link
                href="/privacy#cookies"
                onClick={() => setPrefsOpen(false)}
                className="text-xs font-semibold text-[#1834D9] hover:text-[#2A1228]"
              >
                Full Cookie Table &rarr;
              </Link>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={essentialOnly}
                  className="btn-press rounded-xl border border-[#DBD6D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#171317] hover:bg-[#EFECE9]"
                >
                  Essential Only
                </button>
                <button
                  type="button"
                  onClick={saveCustom}
                  className="btn-press btn-sheen rounded-xl bg-[#2244FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1834D9]"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { Smartphone, Download, Share2, X, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __supsaDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

function isRunningAsInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMedia =
    window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return standaloneMedia || iosStandalone;
}

export const MobileAppInstallBanner: React.FC = () => {
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    isRunningAsInstalledApp()
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== 'undefined' ? window.__supsaDeferredPrompt || null : null
    );
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [fallbackModalOpen, setFallbackModalOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const updateStandalone = () => setIsStandalone(isRunningAsInstalledApp());
    updateStandalone();
    mq?.addEventListener?.('change', updateStandalone);

    const syncFromWindow = () => {
      if (window.__supsaDeferredPrompt) {
        setDeferredPrompt(window.__supsaDeferredPrompt);
      }
    };
    syncFromWindow();

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__supsaDeferredPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__supsaDeferredPrompt = null;
      setDeferredPrompt(null);
      setInstalled(true);
      setIsStandalone(true);
      setFallbackModalOpen(false);
    };

    window.addEventListener('supsa:install-ready', syncFromWindow);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mq?.removeEventListener?.('change', updateStandalone);
      window.removeEventListener('supsa:install-ready', syncFromWindow);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Do NOT show the download banner when running inside the installed mobile app
  if (isStandalone || installed) {
    return null;
  }

  const isIos =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  const handleInstallClick = async () => {
    const promptEvent = deferredPrompt || window.__supsaDeferredPrompt;
    if (promptEvent) {
      try {
        setInstalling(true);
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === 'accepted') {
          setInstalled(true);
        }
      } finally {
        setInstalling(false);
        window.__supsaDeferredPrompt = null;
        setDeferredPrompt(null);
      }
      return;
    }

    // Fallback popup only for browsers that do not expose beforeinstallprompt (e.g. iOS Safari or already-installed app)
    setFallbackModalOpen(true);
  };

  return (
    <>
      <section className="py-10 bg-gradient-to-r from-[#081933] via-[#0B2241] to-[#132F57] text-white border-t border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-[#00AEEF]/30 bg-white/5 backdrop-blur-sm p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-start gap-4 text-center sm:text-left">
              <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-[#00AEEF]/20 border border-[#00AEEF]/40 items-center justify-center shrink-0">
                <Smartphone className="w-6 h-6 text-[#00AEEF]" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#00AEEF]">
                  <Smartphone className="w-3.5 h-3.5 sm:hidden" /> SUPSA Mobile App
                </span>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white">
                  Get the SUPSA App on Your Phone
                </h3>
                <p className="text-xs sm:text-sm text-[#E0F2FE]/80 max-w-xl">
                  Install SUPSA directly on your Android or iPhone home screen for
                  instant one-tap access to the Academic Library, News, Elections,
                  and Mr Supsa AI.
                </p>
              </div>
            </div>

            <div className="shrink-0 w-full sm:w-auto flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={installing}
                onClick={handleInstallClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#00AEEF]/20 transition"
              >
                <Download className="w-4 h-4" />
                {installing ? 'Opening Install...' : 'Download Mobile App'}
              </button>
              <span className="text-[11px] text-slate-300">
                Free · Lightweight · Android &amp; iOS
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Install Popup for iOS Safari / browsers without native beforeinstallprompt */}
      {fallbackModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setFallbackModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-[#0B2241] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/brand/icon-192.png"
                  alt="SUPSA App Icon"
                  className="w-12 h-12 rounded-xl border border-[#E2E8F0] object-contain p-1"
                />
                <div>
                  <h4 className="font-display font-bold text-base text-[#0B2241]">
                    Install SUPSA App
                  </h4>
                  <p className="text-xs text-slate-500">supsa-de99e.web.app</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFallbackModalOpen(false)}
                aria-label="Close install popup"
                className="p-1 text-slate-400 hover:text-[#0B2241]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIos ? (
              <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-3.5 text-xs text-[#0B2241] space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-[#0284C7]" /> Install on iPhone / iPad:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-slate-700">
                  <li>
                    Tap the <strong>Share</strong> button at the bottom of Safari.
                  </li>
                  <li>
                    Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-3.5 text-xs text-[#0B2241] space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0284C7]" /> Instant Install Ready in Chrome / Edge
                </p>
                <p className="text-slate-600 leading-relaxed">
                  If the native Install dialog did not appear automatically, the SUPSA app may already be installed on your device or your current browser (such as an in-app browser) restricts one-tap install—open{' '}
                  <span className="font-mono font-semibold">supsa-de99e.web.app</span> in Chrome or Edge to install in one tap.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFallbackModalOpen(false)}
              className="w-full rounded-xl bg-[#0B2241] hover:bg-[#132F57] py-2.5 text-xs font-semibold text-white transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

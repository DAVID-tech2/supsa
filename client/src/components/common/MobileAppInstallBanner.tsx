import React, { useEffect, useState } from 'react';
import { Smartphone, Download, CheckCircle2, Share2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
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
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const updateStandalone = () => setIsStandalone(isRunningAsInstalledApp());
    updateStandalone();
    mq?.addEventListener?.('change', updateStandalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mq?.removeEventListener?.('change', updateStandalone);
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
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowManualGuide((prev) => !prev);
  };

  return (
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
              onClick={handleInstallClick}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#00AEEF]/20 transition"
            >
              <Download className="w-4 h-4" />
              Download Mobile App
            </button>
            <span className="text-[11px] text-slate-300">
              Free · Lightweight · Android &amp; iOS
            </span>
          </div>
        </div>

        {showManualGuide && (
          <div className="mt-4 rounded-xl border border-[#00AEEF]/30 bg-[#081933]/90 p-4 text-xs text-[#E0F2FE] space-y-2">
            <p className="font-semibold text-white flex items-center gap-1.5">
              {isIos ? (
                <>
                  <Share2 className="w-4 h-4 text-[#00AEEF]" /> Install on iPhone / iPad (Safari):
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#00AEEF]" /> Quick Install Steps:
                </>
              )}
            </p>
            {isIos ? (
              <ol className="list-decimal list-inside space-y-1 text-slate-300">
                <li>
                  Tap the <strong>Share</strong> icon at the bottom of Safari.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                  <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal list-inside space-y-1 text-slate-300">
                <li>
                  Tap your browser menu (<strong>⋮</strong> in Chrome or Edge).
                </li>
                <li>
                  Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>,
                  then confirm <strong>Install</strong>.
                </li>
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

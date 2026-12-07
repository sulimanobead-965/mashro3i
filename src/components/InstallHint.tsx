import { useEffect, useState } from "react";
import { Share, PlusSquare, X, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const KEY = "install_hint_dismissed";

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const InstallHint = () => {
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
  });
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const close = () => {
    setDismissed(true);
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
  };

  if (dismissed || isStandalone()) return null;
  if (!prompt && !isIos()) return null;

  return (
    <div className="mb-3 flex items-start gap-3 rounded-2xl border bg-card p-3 text-sm shadow-sm">
      <div className="flex-1 leading-relaxed">
        <p className="font-semibold">ثبّت «مشروعي» كتطبيق</p>
        {prompt ? (
          <p className="text-muted-foreground">يفتح من الشاشة الرئيسية بملء الشاشة.</p>
        ) : (
          <p className="text-muted-foreground">
            اضغط <Share className="inline h-4 w-4 align-[-3px]" aria-label="مشاركة" /> ثم «إضافة إلى الشاشة الرئيسية» <PlusSquare className="inline h-4 w-4 align-[-3px]" aria-hidden="true" />
          </p>
        )}
        {prompt && (
          <Button
            size="sm"
            className="mt-2 gap-1 rounded-full"
            onClick={async () => { await prompt.prompt(); setPrompt(null); close(); }}
          >
            <Download className="h-4 w-4" /> تثبيت
          </Button>
        )}
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={close} aria-label="إغلاق">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Settings, Sparkles, Copy, Plus, Link2, MessageCircle, KeyRound } from "lucide-react";
import guideWave from "@/assets/guide/wave.png";
import guidePoint from "@/assets/guide/point.png";
import guidePhone from "@/assets/guide/phone.png";
import guideThumbs from "@/assets/guide/thumbs.png";

export const CLAUDE_TOUR_KEY = "claude_tour_done";
export const CLAUDE_TOUR_EVENT = "open-claude-tour";

export const openClaudeTour = () => window.dispatchEvent(new Event(CLAUDE_TOUR_EVENT));

type Visual = "settings" | "tab" | "copy" | "connectors" | "paste" | "chat" | null;

interface Step {
  title: string;
  body: string;
  pose: string;
  visual: Visual;
  /** CSS selector of an element on the page to spotlight */
  target?: string;
}

const STEPS: Step[] = [
  {
    title: "هلا والله!",
    body: "اربط «مشروعي» مع Claude، وبعدها كلّمه عادي يضيف فواتيرك ويسجّل دفعاتك ويحسب مصاريفك. تعال أوريك شلون في دقيقة.",
    pose: guideWave,
    visual: null,
  },
  {
    title: "افتح الإعدادات",
    body: "اضغط على الترس اللي فوق عشان تفتح إعدادات مشروعك.",
    pose: guidePoint,
    visual: "settings",
    target: "[data-tour='settings']",
  },
  {
    title: "تبويب Claude",
    body: "ادخل تبويب Claude، اكتب كلمة المرور واضغط «إنشاء رابط الربط».",
    pose: guidePoint,
    visual: "tab",
  },
  {
    title: "انسخ الرابط",
    body: "بيطلع لك رابط خاص فيك. انسخه بزر النسخ، ولا تعطيه أحد.",
    pose: guidePhone,
    visual: "copy",
  },
  {
    title: "روح لتطبيق Claude",
    body: "افتح Claude، ثم الإعدادات، ثم الموصّلات، واضغط «إضافة موصّل مخصص».",
    pose: guidePhone,
    visual: "connectors",
  },
  {
    title: "الصق الرابط",
    body: "اكتب الاسم «مشروعي» والصق الرابط، واضغط «إضافة». خلاص انربط!",
    pose: guidePoint,
    visual: "paste",
  },
  {
    title: "جرّبه الحين",
    body: "في أي محادثة قل له: «أضف راتب الحارس 50 د.ك» أو «كم صرفت على الحديد؟» ويتحدّث مشروعك على طول.",
    pose: guideThumbs,
    visual: "chat",
  },
];

function Mock({ visual }: { visual: Visual }) {
  if (!visual) return null;
  const frame = "rounded-2xl bg-white/95 p-3 text-[13px] text-[#3B2C20] shadow-lg";
  switch (visual) {
    case "settings":
      return (
        <div className={`${frame} flex items-center justify-center gap-3`}>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2AE1C]/20 ring-2 ring-[#F2AE1C] animate-pulse">
            <Settings className="h-6 w-6 text-[#B07A0C]" />
          </span>
          <span className="font-bold">الإعدادات</span>
        </div>
      );
    case "tab":
      return (
        <div className={`${frame} space-y-2`}>
          <div className="flex gap-1 rounded-xl bg-[#F3EEE6] p-1 text-[11px]">
            <span className="flex-1 rounded-lg bg-white py-1 text-center font-bold shadow ring-2 ring-[#F2AE1C]">
              <Sparkles className="inline h-3 w-3" /> Claude
            </span>
            <span className="flex-1 py-1 text-center opacity-60">الحساب</span>
            <span className="flex-1 py-1 text-center opacity-60">الألوان</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2 text-[#9a8a7a]">
            <KeyRound className="h-3.5 w-3.5" /> ••••••
          </div>
          <div className="flex items-center justify-center gap-1 rounded-full bg-[#F2AE1C] py-2 font-bold">
            <Link2 className="h-3.5 w-3.5" /> إنشاء رابط الربط
          </div>
        </div>
      );
    case "copy":
      return (
        <div className={`${frame} flex items-center gap-2`}>
          <div dir="ltr" className="flex-1 truncate rounded-xl bg-[#F3EEE6] px-3 py-2 font-mono text-[11px]">
            https://…/mashro3i-mcp/mcp/•••••
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2AE1C] ring-4 ring-[#F2AE1C]/30 animate-pulse">
            <Copy className="h-4 w-4" />
          </span>
        </div>
      );
    case "connectors":
      return (
        <div className={`${frame} space-y-1.5`}>
          <div className="text-[11px] text-[#9a8a7a]">Claude ‹ الإعدادات</div>
          <div className="rounded-xl bg-[#F3EEE6] px-3 py-2 font-bold">الموصّلات (Connectors)</div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2 ring-2 ring-[#F2AE1C]">
            <Plus className="h-4 w-4" /> إضافة موصّل مخصص
          </div>
        </div>
      );
    case "paste":
      return (
        <div className={`${frame} space-y-2`}>
          <div className="rounded-xl border px-3 py-1.5">مشروعي</div>
          <div dir="ltr" className="truncate rounded-xl border px-3 py-1.5 font-mono text-[11px] ring-2 ring-[#F2AE1C]">
            https://…/mashro3i-mcp/mcp/•••••
          </div>
          <div className="rounded-full bg-[#3B2C20] py-1.5 text-center font-bold text-white">إضافة</div>
        </div>
      );
    case "chat":
      return (
        <div className={`${frame} space-y-2`}>
          <div className="mr-auto w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-[#F3EEE6] px-3 py-1.5">
            أضف راتب الحارس 50 د.ك
          </div>
          <div className="ml-auto flex w-fit max-w-[85%] items-center gap-1.5 rounded-2xl rounded-br-sm bg-[#F2AE1C]/25 px-3 py-1.5">
            <MessageCircle className="h-3.5 w-3.5" /> تمت الإضافة ✓
          </div>
        </div>
      );
  }
}

interface Props {
  /** Show automatically the first time (until finished or skipped) */
  auto?: boolean;
}

export default function ClaudeTour({ auto = true }: Props) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    let done = false;
    try { done = localStorage.getItem(CLAUDE_TOUR_KEY) === "1"; } catch { /* ignore */ }
    if (auto && !done) {
      const t = setTimeout(() => setOpen(true), 700);
      return () => clearTimeout(t);
    }
  }, [auto]);

  useEffect(() => {
    const show = () => { setI(0); setOpen(true); };
    window.addEventListener(CLAUDE_TOUR_EVENT, show);
    return () => window.removeEventListener(CLAUDE_TOUR_EVENT, show);
  }, []);

  const step = STEPS[i];

  useEffect(() => {
    if (!open || !step.target) { setRect(null); return; }
    const el = document.querySelector(step.target);
    const update = () => setRect(el ? el.getBoundingClientRect() : null);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open, i, step.target]);

  // preload poses
  useEffect(() => {
    [guideWave, guidePoint, guidePhone, guideThumbs].forEach((src) => { const im = new Image(); im.src = src; });
  }, []);

  const finish = () => {
    try { localStorage.setItem(CLAUDE_TOUR_KEY, "1"); } catch { /* ignore */ }
    setOpen(false);
  };

  if (!open) return null;
  const last = i === STEPS.length - 1;
  const pad = 8;

  return createPortal(
    <div className="fixed inset-0 z-[100] select-none" dir="rtl" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* dim layer with optional spotlight hole */}
      {rect ? (
        <div
          className="absolute rounded-full transition-all duration-300"
          style={{
            top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(20,14,8,0.72), 0 0 0 4px #F2AE1C",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(20,14,8,0.72)] backdrop-blur-[2px]" />
      )}

      <button
        onClick={finish}
        className="top-safe absolute right-4 mt-3 rounded-full border border-white/30 bg-black/30 px-4 py-1.5 text-sm font-bold text-white backdrop-blur"
      >
        تخطّي ✕
      </button>

      <div className="pb-safe absolute inset-x-0 bottom-0 mx-auto flex max-w-lg flex-col gap-3 px-4 pb-6">
        <div className="ms-[6.5rem]"><Mock visual={step.visual} /></div>

        <div className="relative flex items-end">
          <div className="relative z-10 ms-[6.5rem] flex-1 rounded-[1.75rem] border border-white/10 bg-[#1F1912]/95 p-5 text-white shadow-2xl">
            <h3 className="text-xl font-extrabold text-[#F7C548]">{step.title}</h3>
            <p className="mt-2 text-[15px] leading-7 text-white/90">{step.body}</p>

            <div className="mt-4 flex items-center gap-1.5">
              {STEPS.map((_, k) => (
                <span
                  key={k}
                  className={`h-2 rounded-full transition-all ${k === i ? "w-7 bg-[#F7C548]" : "w-2 bg-white/30"}`}
                />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                onClick={() => (last ? finish() : setI(i + 1))}
                className="rounded-full bg-gradient-to-b from-[#F7C548] to-[#E39B10] px-8 py-3 text-base font-extrabold text-[#3B2C20] shadow-[0_6px_20px_rgba(242,174,28,0.45)] active:scale-95"
              >
                {last ? "يلا نبدأ" : "التالي"}
              </button>
              {i > 0 ? (
                <button onClick={() => setI(i - 1)} className="text-sm text-white/70 underline underline-offset-4">
                  السابق
                </button>
              ) : (
                <button onClick={finish} className="text-sm text-white/70 underline underline-offset-4">
                  تخطّي الشرح
                </button>
              )}
            </div>
          </div>
          <img
            key={step.pose}
            src={step.pose}
            alt=""
            className="pointer-events-none absolute bottom-0 right-[-1.25rem] z-20 h-72 w-auto max-w-[9.5rem] object-contain object-bottom drop-shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-300"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

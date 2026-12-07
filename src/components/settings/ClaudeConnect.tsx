import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Check, Link2, Sparkles, ShieldAlert, PlayCircle } from "lucide-react";
import { openClaudeTour } from "@/components/ClaudeTour";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const MCP_BASE = ((import.meta.env.VITE_MCP_URL as string | undefined) || `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mashro3i-mcp`).replace(/\/+$/, "");

const T = {
  ar: {
    title: "الربط مع Claude",
    desc: "اربط مشروعك بحسابك في Claude، وبعدها تقدر تكلم Claude عادي: «أضف راتب الحارس 50 د.ك» أو «كم صرفت على الحديد؟» ويتحدّث المشروع مباشرة.",
    notReady: "خدمة الربط لم تُفعَّل بعد على هذا الموقع.",
    password: "أدخل كلمة المرور للتأكيد",
    create: "إنشاء رابط الربط",
    creating: "جارٍ الإنشاء…",
    wrong: "كلمة المرور غير صحيحة",
    failed: "تعذّر الاتصال بخدمة الربط",
    copied: "تم نسخ الرابط",
    yourLink: "رابط الموصّل",
    steps: [
      "افتح Claude، ثم الإعدادات، ثم الموصّلات (Connectors).",
      "اضغط «إضافة موصّل مخصص» (Add custom connector).",
      "اكتب الاسم: مشروعي، والصق الرابط، ثم «إضافة».",
      "فعّل الموصّل في المحادثة واطلب ما تريد.",
    ],
    warn: "الرابط يعطي صلاحية كاملة على بيانات مشروعك (إضافة وتعديل وحذف). لا تشاركه مع أحد. لإلغائه غيّر كلمة المرور من تبويب الحساب.",
  },
  en: {
    title: "Connect to Claude",
    desc: "Link your project to your Claude account, then just ask Claude: “Add guard salary 50 KWD” or “How much did I spend on steel?” and the project updates directly.",
    notReady: "The connector service is not enabled on this site yet.",
    password: "Enter your password to confirm",
    create: "Create connector link",
    creating: "Creating…",
    wrong: "Wrong password",
    failed: "Could not reach the connector service",
    copied: "Link copied",
    yourLink: "Connector link",
    steps: [
      "Open Claude → Settings → Connectors.",
      "Tap “Add custom connector”.",
      "Name it Mashro3i, paste the link, then Add.",
      "Enable the connector in a chat and ask away.",
    ],
    warn: "This link gives full access to your project data (add, edit, delete). Keep it private. To revoke it, change your password in the Account tab.",
  },
};

export default function ClaudeConnect() {
  const { language } = useLanguage();
  const s = T[language === "en" ? "en" : "ar"];
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const create = async () => {
    if (!MCP_BASE) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const email = data.user?.email;
      if (!email) throw new Error("no user");
      const r = await fetch(`${MCP_BASE}/link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (r.status === 401) { toast.error(s.wrong); return; }
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      setLink(j.url);
      setPassword("");
    } catch {
      toast.error(s.failed);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success(s.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* user can copy by hand */ }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          {s.title}
        </CardTitle>
        <CardDescription className="leading-relaxed">{s.desc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 max-w-xl">
        {!MCP_BASE ? (
          <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{s.notReady}</p>
        ) : !link ? (
          <div className="space-y-3">
            <Label htmlFor="mcp-password">{s.password}</Label>
            <Input
              id="mcp-password"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••"
            />
            <Button onClick={create} disabled={busy || !password} className="w-full gap-2 rounded-full">
              <Link2 className="h-4 w-4" />
              {busy ? s.creating : s.create}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{s.yourLink}</Label>
              <div className="flex gap-2">
                <Input readOnly value={link} dir="ltr" className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
                <Button onClick={copy} size="icon" variant="secondary" className="shrink-0" aria-label="copy">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <ol className="space-y-2">
              {s.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <Button variant="outline" onClick={openClaudeTour} className="w-full gap-2 rounded-full">
          <PlayCircle className="h-4 w-4" />
          {language === "en" ? "Show me how" : "اعرض الشرح خطوة بخطوة"}
        </Button>
        <div className="flex items-start gap-2 rounded-2xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{s.warn}</span>
        </div>
      </CardContent>
    </Card>
  );
}

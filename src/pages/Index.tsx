import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CostsTable } from "@/components/CostsTable";
import { ReportsSection } from "@/components/ReportsSection";
import { ImageUploadAnalysis } from "@/components/ImageUploadAnalysis";
import { BudgetPage } from "@/components/budget/BudgetPage";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { HomeIcon, type HomeSection } from "@/components/HomeIcon";
import { InstallHint } from "@/components/InstallHint";
import ClaudeTour, { CLAUDE_TOUR_EVENT } from "@/components/ClaudeTour";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogOut, User, Settings, X, Pencil, Check, ArrowRight } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useNavigate } from "react-router-dom";
import { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import logo from "@/assets/mashro3i-logo.png";
import { useLanguage } from "@/contexts/LanguageContext";

interface Cost {
  id: string;
  name: string;
  value: number;
  date: string;
  category: string;
  user_id?: string;
}

interface Obligation {
  id: string;
  category: string;
  description: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
}

interface Asset {
  id: string;
  name: string;
  type: string;
  value: number;
  purchase_date: string | null;
  notes: string | null;
}

const Index = () => {
  const [costs, setCosts] = useState<Cost[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState<string>("");
  const [projectName, setProjectName] = useState<string>("مشروعي");
  const [editingProjectName, setEditingProjectName] = useState(false);
  const [tempProjectName, setTempProjectName] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  useEffect(() => {
    const close = () => { setShowSettings(false); setView("home"); };
    window.addEventListener(CLAUDE_TOUR_EVENT, close);
    return () => window.removeEventListener(CLAUDE_TOUR_EVENT, close);
  }, []);
  const [view, setView] = useState<"home" | HomeSection>("home");
  const navigate = useNavigate();
  const { t, dir } = useLanguage();

  const fetchObligations = async () => {
    const { data } = await supabase
      .from("budget_obligations")
      .select("*")
      .order("due_date", { ascending: true });
    setObligations(data || []);
  };

  const fetchAssets = async () => {
    const { data } = await supabase
      .from("assets")
      .select("*")
      .order("created_at", { ascending: false });
    setAssets(data || []);
  };

  const fetchCosts = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("construction_costs")
      .select("*")
      .order("date", { ascending: false });

    if (error) {
      console.error("Error fetching costs:", error);
      setIsLoading(false);
      return;
    }

    setCosts(data || []);
    setIsLoading(false);
  };

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("username, phone, project_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (data && !error) {
      setUsername(data.phone || data.username);
      setProjectName(data.project_name || "مشروعي");
    }
  };

  const handleSaveProjectName = async () => {
    if (!session?.user?.id || !tempProjectName.trim()) return;

    const { error } = await supabase
      .from("profiles")
      .update({ project_name: tempProjectName.trim() })
      .eq("user_id", session.user.id);

    if (error) {
      toast.error("حدث خطأ أثناء حفظ اسم المشروع");
      return;
    }

    setProjectName(tempProjectName.trim());
    setEditingProjectName(false);
    toast.success(t('success.projectNameSaved'));
  };

  const startEditingProjectName = () => {
    setTempProjectName(projectName);
    setEditingProjectName(true);
  };

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        if (!session) {
          navigate("/auth");
        } else if (session.user) {
          setTimeout(() => {
            fetchProfile(session.user.id);
          }, 0);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) {
        navigate("/auth");
      } else if (session.user) {
        fetchProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (session) {
      fetchCosts();
      fetchObligations();
      fetchAssets();

      const channel = supabase
        .channel('construction_costs_changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'construction_costs'
          },
          () => {
            fetchCosts();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'budget_obligations'
          },
          () => {
            fetchObligations();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [session]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(t('common.error'));
    } else {
      toast.success(t('success.loggedOut'));
      navigate("/auth");
    }
  };

  if (isLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-xl text-muted-foreground">{t('common.loading')}</div>
      </div>
    );
  }

  const sections: { key: HomeSection; label: string }[] = [
    { key: "invoice", label: t('home.addInvoice') },
    { key: "costs", label: t('tabs.costs') },
    { key: "budget", label: t('tabs.budget') },
    { key: "reports", label: t('tabs.reports') },
  ];
  const currentSection = sections.find((s) => s.key === view);

  const projectNameEditor = editingProjectName ? (
    <div className="flex items-center gap-1">
      <Input
        value={tempProjectName}
        onChange={(e) => setTempProjectName(e.target.value)}
        className="h-9 w-48 text-center"
        aria-label={t('home.projectName')}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSaveProjectName();
          if (e.key === 'Escape') setEditingProjectName(false);
        }}
      />
      <Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleSaveProjectName} aria-label={t('common.save')}>
        <Check className="h-4 w-4" />
      </Button>
    </div>
  ) : (
    <div className="flex items-center gap-1">
      <h1 className="text-2xl font-extrabold text-foreground">{projectName}</h1>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={startEditingProjectName} aria-label={t('home.editProjectName')}>
        <Pencil className="h-4 w-4" />
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      {view === "home" ? (
        <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-safe pb-safe">
          <div className="flex items-center justify-end gap-1">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setShowSettings(true)} aria-label={t('tabs.settings')} data-tour="settings">
              <HomeIcon section="settings" plain size={32} />
            </Button>
            <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={handleLogout} aria-label={t('logout')}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
            <img src={logo} alt="MASHRO3I" className="h-56 w-auto drop-shadow-[0_12px_28px_rgba(180,120,30,0.18)]" />
            {projectNameEditor}
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <User className="h-4 w-4" aria-hidden="true" />
              <span dir="ltr">{username || t('user')}</span>
            </span>
          </div>

          <InstallHint />
          <ClaudeTour />
          <nav aria-label={t('home.sections')} className="grid grid-cols-4 gap-1 rounded-[28px] bg-card px-2 py-4 shadow-[0_8px_24px_rgba(90,60,20,0.08)]">
            {sections.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setView(s.key)}
                className="flex flex-col items-center gap-2 rounded-2xl py-2 text-foreground transition-transform active:scale-95"
              >
                <HomeIcon section={s.key} size={68} />
                <span className="text-[13px] font-semibold leading-tight">{s.label}</span>
              </button>
            ))}
          </nav>
        </div>
      ) : (
        <>
          <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur top-safe">
            <div className="container mx-auto flex items-center justify-between gap-3 px-3 py-2 sm:px-4">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => setView("home")} aria-label={t('tabs.home')}>
                  <ArrowRight className={`h-5 w-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </Button>
                <span className="flex h-9 w-9 items-center justify-center">
                  {currentSection && <HomeIcon section={currentSection.key} plain size={36} />}
                </span>
                <h1 className="text-lg font-bold">{currentSection?.label}</h1>
              </div>
              <button type="button" onClick={() => setView("home")} aria-label={t('tabs.home')}>
                <img src={logo} alt="MASHRO3I" className="h-11 w-auto" />
              </button>
            </div>
          </header>

          <main className="container mx-auto px-3 py-4 pb-safe sm:px-4 sm:py-8 space-y-6">
            {view === "invoice" && <ImageUploadAnalysis onSuccess={fetchCosts} />}
            {view === "costs" && <CostsTable costs={costs} onUpdate={fetchCosts} />}
            {view === "budget" && <BudgetPage />}
            {view === "reports" && (
              <ReportsSection costs={costs} obligations={obligations} assets={assets} projectName={projectName} />
            )}
          </main>
        </>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-card rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" dir={dir}>
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold">{t('settings.title')}</h2>
              <Button variant="ghost" size="icon" onClick={() => setShowSettings(false)} aria-label={t('common.cancel')}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-4">
              <SettingsPage />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;

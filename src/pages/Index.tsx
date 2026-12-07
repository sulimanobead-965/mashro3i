import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CostsTable } from "@/components/CostsTable";
import { ReportsSection } from "@/components/ReportsSection";
import { ImageUploadAnalysis } from "@/components/ImageUploadAnalysis";
import { BudgetPage } from "@/components/budget/BudgetPage";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogOut, User, Settings, X, Building2, Pencil, Check } from "lucide-react";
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

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-3 sm:py-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-4">
              <img src={logo} alt="MASHRO3I" className="h-12 sm:h-14 w-auto" />
              <p className="hidden sm:block text-xl text-muted-foreground">{t('app.subtitle')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2 text-sm sm:border-l sm:pl-4">
                <Building2 className="h-4 w-4 text-primary" />
                {editingProjectName ? (
                  <div className="flex items-center gap-1">
                    <Input
                      value={tempProjectName}
                      onChange={(e) => setTempProjectName(e.target.value)}
                      className="h-7 w-32 text-sm"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveProjectName();
                        if (e.key === 'Escape') setEditingProjectName(false);
                      }}
                    />
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleSaveProjectName}>
                      <Check className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{projectName}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={startEditingProjectName}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4" />
                <span dir="ltr">{username || t('user')}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-24">
        <div
          className="relative mb-4 sm:mb-8 h-32 sm:h-52 overflow-hidden rounded-xl shadow-md bg-primary/20"
          style={{ backgroundImage: `url(${import.meta.env.BASE_URL}cover.jpg)`, backgroundSize: "cover", backgroundPosition: "65% 60%", filter: "sepia(0.2)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C0E]/65 via-[#2A1C0E]/10 to-transparent" />
          <div className="absolute bottom-3 sm:bottom-5 inset-x-4 sm:inset-x-6 text-white">
            <h1 className="text-xl sm:text-3xl font-bold drop-shadow">{projectName}</h1>
            <p className="text-xs sm:text-sm opacity-90 drop-shadow">{t('auth.subtitle')}</p>
          </div>
        </div>
        <Tabs defaultValue="home" className="w-full">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-4 mb-4 sm:mb-8">
            <TabsTrigger value="home">{t('tabs.home')}</TabsTrigger>
            <TabsTrigger value="costs">{t('tabs.costs')}</TabsTrigger>
            <TabsTrigger value="budget">{t('tabs.budget')}</TabsTrigger>
            <TabsTrigger value="reports">{t('tabs.reports')}</TabsTrigger>
          </TabsList>

          <TabsContent value="home" className="space-y-6">
            <ImageUploadAnalysis onSuccess={fetchCosts} />
          </TabsContent>

          <TabsContent value="costs" className="space-y-6">
            <CostsTable costs={costs} onUpdate={fetchCosts} />
          </TabsContent>

          <TabsContent value="budget" className="space-y-6">
            <BudgetPage />
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <ReportsSection costs={costs} obligations={obligations} assets={assets} projectName={projectName} />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 border-t bg-card py-3">
        <div className="container mx-auto px-2 sm:px-4 flex justify-center gap-1 sm:gap-4">
          <LanguageSwitcher />
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowSettings(true)}
          >
            <Settings className="h-5 w-5" />
            {t('tabs.settings')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground hover:text-foreground"
            onClick={handleLogout}
            title={t('logout')}
          >
            <LogOut className="h-5 w-5" />
            {t('logout')}
          </Button>
        </div>
      </footer>

      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-card rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" dir={dir}>
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold">{t('settings.title')}</h2>
              <Button variant="ghost" size="icon" onClick={() => setShowSettings(false)}>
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

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ObligationsSection } from "./ObligationsSection";
import { CashFlowSection } from "./CashFlowSection";
import { AssetsSection } from "./AssetsSection";
import { useLanguage } from "@/contexts/LanguageContext";

interface Obligation {
  id: string;
  category: string;
  description: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
}

interface CashFlow {
  id: string;
  type: string;
  description: string;
  amount: number;
  expected_date: string;
  is_recurring: boolean;
}

interface Asset {
  id: string;
  name: string;
  type: string;
  value: number;
  purchase_date: string | null;
  notes: string | null;
}

export function BudgetPage() {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const { t } = useLanguage();

  const fetchObligations = async () => {
    const { data } = await supabase
      .from("budget_obligations")
      .select("*")
      .order("due_date", { ascending: true });
    setObligations(data || []);
  };

  const fetchCashFlows = async () => {
    const { data } = await supabase
      .from("cash_flows")
      .select("*")
      .order("expected_date", { ascending: true });
    setCashFlows(data || []);
  };

  const fetchAssets = async () => {
    const { data } = await supabase
      .from("assets")
      .select("*")
      .order("created_at", { ascending: false });
    setAssets(data || []);
  };

  useEffect(() => {
    fetchObligations();
    fetchCashFlows();
    fetchAssets();
  }, []);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="obligations" className="w-full">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-3 mb-6">
          <TabsTrigger value="obligations">{t('budget.obligations')}</TabsTrigger>
          <TabsTrigger value="cashflow">{t('budget.cashFlow')}</TabsTrigger>
          <TabsTrigger value="assets">{t('budget.assets')}</TabsTrigger>
        </TabsList>

        <TabsContent value="obligations">
          <ObligationsSection obligations={obligations} onUpdate={fetchObligations} />
        </TabsContent>

        <TabsContent value="cashflow">
          <CashFlowSection cashFlows={cashFlows} onUpdate={fetchCashFlows} />
        </TabsContent>

        <TabsContent value="assets">
          <AssetsSection assets={assets} onUpdate={fetchAssets} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

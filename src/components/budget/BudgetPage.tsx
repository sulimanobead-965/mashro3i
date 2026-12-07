import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ObligationsSection } from "./ObligationsSection";

interface Obligation {
  id: string;
  category: string;
  description: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
}



export function BudgetPage() {
  const [obligations, setObligations] = useState<Obligation[]>([]);

  const fetchObligations = async () => {
    const { data } = await supabase
      .from("budget_obligations")
      .select("*")
      .order("due_date", { ascending: true });
    setObligations(data || []);
  };



  useEffect(() => {
    fetchObligations();
  }, []);

  return (
    <div className="space-y-6">
      <ObligationsSection obligations={obligations} onUpdate={fetchObligations} />
    </div>
  );
}

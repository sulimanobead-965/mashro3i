import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Edit2, Check, X, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

interface CashFlow {
  id: string;
  type: string;
  description: string;
  amount: number;
  expected_date: string;
  is_recurring: boolean;
}

interface CashFlowSectionProps {
  cashFlows: CashFlow[];
  onUpdate: () => void;
}

export function CashFlowSection({ cashFlows, onUpdate }: CashFlowSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: "income",
    description: "",
    amount: "",
    expected_date: "",
    is_recurring: false,
  });
  const { t } = useLanguage();

  const resetForm = () => {
    setFormData({ type: "income", description: "", amount: "", expected_date: "", is_recurring: false });
    setIsAdding(false);
    setEditingId(null);
  };

  const handleAdd = async () => {
    if (!formData.description || !formData.amount || !formData.expected_date) {
      toast.error(t('error.fillAllFields'));
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("cash_flows").insert({
      user_id: user.id,
      type: formData.type,
      description: formData.description,
      amount: parseFloat(formData.amount),
      expected_date: formData.expected_date,
      is_recurring: formData.is_recurring,
    });

    if (error) {
      toast.error(t('error.addFailed'));
      return;
    }

    toast.success(t('success.added'));
    resetForm();
    onUpdate();
  };

  const handleUpdate = async (id: string) => {
    const { error } = await supabase.from("cash_flows").update({
      type: formData.type,
      description: formData.description,
      amount: parseFloat(formData.amount),
      expected_date: formData.expected_date,
      is_recurring: formData.is_recurring,
    }).eq("id", id);

    if (error) {
      toast.error(t('error.updateFailed'));
      return;
    }

    toast.success(t('success.updated'));
    resetForm();
    onUpdate();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("cash_flows").delete().eq("id", id);
    if (error) {
      toast.error(t('error.deleteFailed'));
      return;
    }
    toast.success(t('success.deleted'));
    onUpdate();
  };

  const startEdit = (flow: CashFlow) => {
    setEditingId(flow.id);
    setFormData({
      type: flow.type,
      description: flow.description,
      amount: flow.amount.toString(),
      expected_date: flow.expected_date,
      is_recurring: flow.is_recurring,
    });
  };

  const totalIncome = cashFlows.filter(f => f.type === "income").reduce((sum, f) => sum + f.amount, 0);
  const totalExpense = cashFlows.filter(f => f.type === "expense").reduce((sum, f) => sum + f.amount, 0);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{t('cashFlow.title')}</CardTitle>
        <Button onClick={() => setIsAdding(true)} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {t('cashFlow.add')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <Card className="bg-green-50 dark:bg-green-950/30">
            <CardContent className="pt-4 flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('cashFlow.expectedIncome')}</p>
                <p className="text-2xl font-bold text-green-600">{totalIncome.toLocaleString("en-US")} KWD</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-red-50 dark:bg-red-950/30">
            <CardContent className="pt-4 flex items-center gap-3">
              <TrendingDown className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('cashFlow.expectedExpenses')}</p>
                <p className="text-2xl font-bold text-red-600">{totalExpense.toLocaleString("en-US")} KWD</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('cashFlow.netFlow')}</p>
              <p className={`text-2xl font-bold ${totalIncome - totalExpense >= 0 ? "text-green-600" : "text-red-600"}`}>
                {(totalIncome - totalExpense).toLocaleString("en-US")} KWD
              </p>
            </CardContent>
          </Card>
        </div>

        {isAdding && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 border rounded-lg bg-muted/30">
            <div>
              <Label>{t('cashFlow.type')}</Label>
              <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">{t('cashFlow.income')}</SelectItem>
                  <SelectItem value="expense">{t('cashFlow.expense')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t('cashFlow.description')}</Label>
              <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div>
              <Label>{t('cashFlow.amount')}</Label>
              <Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
            </div>
            <div>
              <Label>{t('cashFlow.expectedDate')}</Label>
              <Input type="date" value={formData.expected_date} onChange={(e) => setFormData({ ...formData, expected_date: e.target.value })} />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleAdd} size="sm"><Check className="h-4 w-4" /></Button>
              <Button onClick={resetForm} variant="outline" size="sm"><X className="h-4 w-4" /></Button>
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('cashFlow.type')}</TableHead>
              <TableHead>{t('cashFlow.description')}</TableHead>
              <TableHead>{t('cashFlow.amount')}</TableHead>
              <TableHead>{t('cashFlow.expectedDate')}</TableHead>
              <TableHead>{t('cashFlow.recurring')}</TableHead>
              <TableHead>{t('cashFlow.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cashFlows.map((flow) => (
              <TableRow key={flow.id}>
                {editingId === flow.id ? (
                  <>
                    <TableCell>
                      <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="income">{t('cashFlow.income')}</SelectItem>
                          <SelectItem value="expense">{t('cashFlow.expense')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell><Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} /></TableCell>
                    <TableCell><Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} /></TableCell>
                    <TableCell><Input type="date" value={formData.expected_date} onChange={(e) => setFormData({ ...formData, expected_date: e.target.value })} /></TableCell>
                    <TableCell>
                      <Checkbox checked={formData.is_recurring} onCheckedChange={(v) => setFormData({ ...formData, is_recurring: !!v })} />
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button size="sm" onClick={() => handleUpdate(flow.id)}><Check className="h-4 w-4" /></Button>
                      <Button size="sm" variant="outline" onClick={resetForm}><X className="h-4 w-4" /></Button>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-sm ${flow.type === "income" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                        {flow.type === "income" ? t('cashFlow.income') : t('cashFlow.expense')}
                      </span>
                    </TableCell>
                    <TableCell>{flow.description}</TableCell>
                    <TableCell>{flow.amount.toLocaleString("en-US")} KWD</TableCell>
                    <TableCell>{flow.expected_date}</TableCell>
                    <TableCell>{flow.is_recurring ? t('cashFlow.yes') : t('cashFlow.no')}</TableCell>
                    <TableCell className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => startEdit(flow)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(flow.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

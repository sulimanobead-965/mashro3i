import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, Edit2, Check, X, CreditCard, Search, FilterX } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCategoryNames } from "@/hooks/use-categories";
import { getObligationStatus, statusFromAmounts } from "@/lib/obligationStatus";

interface Obligation {
  id: string;
  category: string;
  description: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
}

interface ObligationsSectionProps {
  obligations: Obligation[];
  onUpdate: () => void;
}

export function ObligationsSection({ obligations, onUpdate }: ObligationsSectionProps) {
  const { t } = useLanguage();
  const settingsCategories = useCategoryNames();
  const categories = Array.from(new Set([
    ...settingsCategories,
    ...obligations.map(o => o.category).filter(Boolean),
  ]));

  const statuses = [
    { value: "unpaid", label: t('obligations.status.unpaid') },
    { value: "pending", label: t('obligations.status.pending') },
    { value: "paid", label: t('obligations.status.paid') },
    { value: "overdue", label: t('obligations.status.overdue') },
  ];
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    category: "",
    description: "",
    amount: "",
    paid_amount: "",
    due_date: "",
    status: "unpaid",
  });

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filteredObligations = obligations.filter((o) => {
    const term = searchTerm.trim().toLowerCase();
    if (term && !o.description.toLowerCase().includes(term) && !o.category.toLowerCase().includes(term)) return false;
    if (filterCategory !== "all" && o.category !== filterCategory) return false;
    if (filterStatus !== "all" && getObligationStatus(o) !== filterStatus) return false;
    if (fromDate && (!o.due_date || o.due_date < fromDate)) return false;
    if (toDate && (!o.due_date || o.due_date > toDate)) return false;
    return true;
  });

  const hasFilters = !!searchTerm || filterCategory !== "all" || filterStatus !== "all" || !!fromDate || !!toDate;
  const clearFilters = () => {
    setSearchTerm("");
    setFilterCategory("all");
    setFilterStatus("all");
    setFromDate("");
    setToDate("");
  };

  // Multi-selection states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [bulkStatus, setBulkStatus] = useState("unpaid");

  // Add payment dialog states
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentObligationId, setPaymentObligationId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");

  // Single delete confirmation
  const [showSingleDeleteDialog, setShowSingleDeleteDialog] = useState(false);
  const [deleteObligationId, setDeleteObligationId] = useState<string | null>(null);

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === "paid") {
      setFormData({ ...formData, status: newStatus, paid_amount: formData.amount });
    } else if (newStatus === "unpaid") {
      setFormData({ ...formData, status: newStatus, paid_amount: "0" });
    } else {
      setFormData({ ...formData, status: newStatus });
    }
  };

  const resetForm = () => {
    setFormData({ category: "", description: "", amount: "", paid_amount: "", due_date: "", status: "unpaid" });
    setIsAdding(false);
    setEditingId(null);
  };

  const handleAdd = async () => {
    if (!formData.category || !formData.description || !formData.amount) {
      toast.error(t('error.fillAllFields'));
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("budget_obligations").insert({
      user_id: user.id,
      category: formData.category,
      description: formData.description,
      amount: parseFloat(formData.amount),
      paid_amount: parseFloat(formData.paid_amount) || 0,
      due_date: formData.due_date || null,
      status: statusFromAmounts(parseFloat(formData.amount), parseFloat(formData.paid_amount) || 0),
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
    const { error } = await supabase.from("budget_obligations").update({
      category: formData.category,
      description: formData.description,
      amount: parseFloat(formData.amount),
      paid_amount: parseFloat(formData.paid_amount) || 0,
      due_date: formData.due_date || null,
      status: formData.status,
    }).eq("id", id);

    if (error) {
      toast.error(t('error.updateFailed'));
      return;
    }

    toast.success(t('success.updated'));
    resetForm();
    onUpdate();
  };

  const confirmDelete = (id: string) => {
    setDeleteObligationId(id);
    setShowSingleDeleteDialog(true);
  };

  const handleDelete = async () => {
    if (!deleteObligationId) return;

    const { error } = await supabase.from("budget_obligations").delete().eq("id", deleteObligationId);
    if (error) {
      toast.error(t('error.deleteFailed'));
      return;
    }
    toast.success(t('success.deleted'));
    setShowSingleDeleteDialog(false);
    setDeleteObligationId(null);
    onUpdate();
  };

  const startEdit = (obligation: Obligation) => {
    setEditingId(obligation.id);
    setFormData({
      category: obligation.category,
      description: obligation.description,
      amount: obligation.amount.toString(),
      paid_amount: obligation.paid_amount.toString(),
      due_date: obligation.due_date || "",
      status: getObligationStatus(obligation),
    });
  };

  // Multi-selection handlers
  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (filteredObligations.length > 0 && filteredObligations.every(o => selectedIds.includes(o.id))) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredObligations.map(o => o.id));
    }
  };

  const handleBulkDelete = async () => {
    for (const id of selectedIds) {
      await supabase.from("budget_obligations").delete().eq("id", id);
    }
    toast.success(t('success.deleted'));
    setSelectedIds([]);
    setShowDeleteDialog(false);
    onUpdate();
  };

  const handleBulkStatusUpdate = async () => {
    for (const id of selectedIds) {
      const obligation = obligations.find(o => o.id === id);
      const updateData: { status: string; paid_amount?: number } = { status: bulkStatus };

      if (bulkStatus === "paid" && obligation) {
        updateData.paid_amount = obligation.amount;
      } else if (bulkStatus === "unpaid") {
        updateData.paid_amount = 0;
      }

      await supabase.from("budget_obligations").update(updateData).eq("id", id);
    }
    toast.success(t('success.updated'));
    setSelectedIds([]);
    setShowStatusDialog(false);
    onUpdate();
  };

  const openPaymentDialog = (obligationId: string) => {
    setPaymentObligationId(obligationId);
    setPaymentAmount("");
    setShowPaymentDialog(true);
  };

  const handleAddPayment = async () => {
    if (!paymentObligationId || !paymentAmount) {
      toast.error(t('error.enterPaymentAmount'));
      return;
    }

    const obligation = obligations.find(o => o.id === paymentObligationId);
    if (!obligation) return;

    const newPayment = parseFloat(paymentAmount);
    if (isNaN(newPayment) || newPayment <= 0) {
      toast.error(t('error.enterValidAmount'));
      return;
    }

    const newPaidAmount = (obligation.paid_amount || 0) + newPayment;
    const remaining = obligation.amount - newPaidAmount;

    // Determine new status based on payment
    const newStatus = statusFromAmounts(obligation.amount, newPaidAmount, obligation.status);

    const { error } = await supabase
      .from("budget_obligations")
      .update({
        paid_amount: newPaidAmount,
        status: newStatus
      })
      .eq("id", paymentObligationId);

    if (error) {
      toast.error(t('error.addFailed'));
      return;
    }

    toast.success(t('success.paymentAdded'));
    setShowPaymentDialog(false);
    setPaymentObligationId(null);
    setPaymentAmount("");
    onUpdate();
  };

  const totalObligations = filteredObligations.reduce((sum, o) => sum + o.amount, 0);
  const totalPaidAmount = filteredObligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
  const totalRemainingAmount = totalObligations - totalPaidAmount;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{t('obligations.title')}</CardTitle>
        <div className="flex flex-wrap gap-2">
          {selectedIds.length > 0 && (
            <>
              <Button onClick={() => setShowStatusDialog(true)} size="sm" variant="outline" className="gap-2">
                <Edit2 className="h-4 w-4" />
                {t('obligations.editStatus')} ({selectedIds.length})
              </Button>
              <Button onClick={() => setShowDeleteDialog(true)} size="sm" variant="destructive" className="gap-2">
                <Trash2 className="h-4 w-4" />
                {t('obligations.delete')} ({selectedIds.length})
              </Button>
            </>
          )}
          <Button onClick={() => setIsAdding(true)} size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            {t('obligations.add')}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Card className="col-span-2 lg:col-span-1 rounded-2xl bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.total')}</p>
              <p className="whitespace-nowrap text-2xl font-bold" dir="ltr" style={{ textAlign: "right" }}>{totalObligations.toLocaleString("en-US")} د.ك</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.paid')}</p>
              <p className="whitespace-nowrap text-lg font-bold text-emerald-700 sm:text-xl" dir="ltr" style={{ textAlign: "right" }}>{totalPaidAmount.toLocaleString("en-US")} د.ك</p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.remaining')}</p>
              <p className="whitespace-nowrap text-lg font-bold text-orange-700 sm:text-xl" dir="ltr" style={{ textAlign: "right" }}>{totalRemainingAmount.toLocaleString("en-US")} د.ك</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 rounded-2xl border bg-muted/30 p-3">
          <div className="col-span-2 space-y-1">
            <Label htmlFor="obligation-search" className="flex items-center gap-1 text-xs text-muted-foreground"><Search className="h-3.5 w-3.5" />{t('common.search')}</Label>
            <Input id="obligation-search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={t('obligations.searchPlaceholder')} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">{t('obligations.category')}</Label>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger aria-label={t('obligations.category')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('costs.allCategories')}</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">{t('obligations.status')}</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger aria-label={t('obligations.status')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('obligations.allStatuses')}</SelectItem>
                {statuses.map((st) => <SelectItem key={st.value} value={st.value}>{st.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="obligation-from" className="text-xs text-muted-foreground">{t('obligations.dueFrom')}</Label>
            <Input id="obligation-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="obligation-to" className="text-xs text-muted-foreground">{t('obligations.dueTo')}</Label>
            <Input id="obligation-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          {hasFilters && (
            <div className="col-span-2 lg:col-span-6 flex items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>{t('obligations.showing').replace('{shown}', String(filteredObligations.length)).replace('{total}', String(obligations.length))}</span>
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1"><FilterX className="h-4 w-4" />{t('costs.clearFilters')}</Button>
            </div>
          )}
        </div>

        {isAdding && (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 rounded-2xl border bg-muted/30 p-4">
            <div>
              <Label>{t('obligations.category')}</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger><SelectValue placeholder={t('common.selectCategory')} /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 lg:col-span-1">
              <Label>{t('obligations.description')}</Label>
              <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div>
              <Label>{t('obligations.amount')}</Label>
              <Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
            </div>
            <div>
              <Label>{t('obligations.paidAmount')}</Label>
              <Input type="number" value={formData.paid_amount} onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })} placeholder="0" />
            </div>
            <div>
              <Label>{t('obligations.dueDate')}</Label>
              <Input type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} />
            </div>
            <div className="col-span-2 lg:col-span-1 flex items-end gap-2">
              <Button onClick={handleAdd} className="h-10 flex-1 gap-1 rounded-full"><Check className="h-4 w-4" />{t('common.add')}</Button>
              <Button onClick={resetForm} variant="outline" className="h-10 flex-1 rounded-full"><X className="h-4 w-4" /></Button>
            </div>
          </div>
        )}

        {filteredObligations.length > 0 && (
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Checkbox
              checked={filteredObligations.every(o => selectedIds.includes(o.id))}
              onCheckedChange={toggleSelectAll}
            />
            {t('costs.selectAll')}
          </label>
        )}

        {filteredObligations.length === 0 ? (
          <p className="rounded-2xl border bg-muted/30 p-8 text-center text-muted-foreground">
            {hasFilters ? t('obligations.noMatches') : t('common.noData')}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredObligations.map((obligation) => {
              const status = getObligationStatus(obligation);
              const paid = obligation.paid_amount || 0;
              const remaining = obligation.amount - paid;
              const selected = selectedIds.includes(obligation.id);
              if (editingId === obligation.id) {
                return (
                  <div key={obligation.id} className="flex flex-col gap-3 rounded-2xl border border-primary bg-card p-4 shadow-sm">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t('obligations.category')}</Label>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t('obligations.description')}</Label>
                      <Input className="h-11" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="min-w-0 space-y-1">
                        <Label className="text-xs text-muted-foreground">{t('obligations.amount')}</Label>
                        <Input className="h-11" type="number" inputMode="decimal" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <Label className="text-xs text-muted-foreground">{t('obligations.paidAmount')}</Label>
                        <Input className="h-11" type="number" inputMode="decimal" value={formData.paid_amount} onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <Label className="text-xs text-muted-foreground">{t('obligations.dueDate')}</Label>
                        <Input className="h-11" type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <Label className="text-xs text-muted-foreground">{t('obligations.status')}</Label>
                        <Select value={formData.status} onValueChange={handleStatusChange}>
                          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {statuses.map((st) => <SelectItem key={st.value} value={st.value}>{st.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button className="h-11 flex-1 gap-1 rounded-full" onClick={() => handleUpdate(obligation.id)}><Check className="h-4 w-4" />{t('common.save')}</Button>
                      <Button variant="outline" className="h-11 flex-1 gap-1 rounded-full" onClick={resetForm}><X className="h-4 w-4" />{t('common.cancel')}</Button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={obligation.id} className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-sm ${selected ? "border-primary bg-accent/60" : "bg-card"}`}>
                  <div className="flex items-start gap-3">
                    <Checkbox checked={selected} onCheckedChange={() => toggleSelect(obligation.id)} aria-label={obligation.description} className="mt-1" />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold leading-snug">{obligation.description}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-foreground/80">{obligation.category}</span>
                        {obligation.due_date && <span dir="ltr">{obligation.due_date}</span>}
                      </div>
                    </div>
                    <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                      status === "paid" ? "bg-emerald-100 text-emerald-800" :
                      status === "overdue" ? "bg-red-100 text-red-800" :
                      status === "unpaid" ? "bg-stone-100 text-stone-700" :
                      "bg-amber-100 text-amber-800"
                    }`}>
                      {statuses.find(st => st.value === status)?.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-muted/50 px-1 py-2">
                      <p className="text-[11px] text-muted-foreground">{t('obligations.amount')}</p>
                      <p className="text-sm font-bold" dir="ltr">{obligation.amount.toLocaleString("en-US")}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 px-1 py-2">
                      <p className="text-[11px] text-emerald-800">{t('obligations.paidAmount')}</p>
                      <p className="text-sm font-bold text-emerald-700" dir="ltr">{paid.toLocaleString("en-US")}</p>
                    </div>
                    <div className="rounded-xl bg-orange-50 px-1 py-2">
                      <p className="text-[11px] text-orange-800">{t('obligations.remainingAmount')}</p>
                      <p className="text-sm font-bold text-orange-700" dir="ltr">{remaining.toLocaleString("en-US")}</p>
                    </div>
                  </div>

                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-orange-200">
                    <div className="h-full bg-emerald-500" style={{ width: `${obligation.amount > 0 ? Math.min(100, (paid / obligation.amount) * 100) : 0}%` }} />
                  </div>

                  <div className="flex items-center justify-end gap-1 border-t pt-2">
                    <Button
                      variant="ghost"
                      className="h-10 gap-1 rounded-full text-emerald-700 hover:text-emerald-800"
                      onClick={() => openPaymentDialog(obligation.id)}
                      disabled={status === "paid"}
                    >
                      <CreditCard className="h-4 w-4" />
                      {t('obligations.addPayment')}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full" onClick={() => startEdit(obligation)} aria-label={t('common.edit')}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full text-destructive hover:text-destructive" onClick={() => confirmDelete(obligation.id)} aria-label={t('common.delete')}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('obligations.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('obligations.confirmDeleteMultiple').replace('{count}', selectedIds.length.toString())}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Single Delete Confirmation Dialog */}
      <AlertDialog open={showSingleDeleteDialog} onOpenChange={setShowSingleDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('obligations.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('obligations.confirmDeleteSingle')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Update Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('obligations.updateStatus')}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label>{t('obligations.status')}</Label>
            <Select value={bulkStatus} onValueChange={setBulkStatus}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground mt-2">
              {t('obligations.updateStatusDescription')} ({selectedIds.length})
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStatusDialog(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleBulkStatusUpdate}>{t('common.confirm')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('obligations.addPayment.title')}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {paymentObligationId && (() => {
              const obligation = obligations.find(o => o.id === paymentObligationId);
              if (!obligation) return null;
              const remaining = obligation.amount - (obligation.paid_amount || 0);
              return (
                <div className="space-y-3">
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">{t('obligations.description')}</p>
                    <p className="font-medium">{obligation.description}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">{t('obligations.totalAmount')}</p>
                      <p className="font-bold">{obligation.amount.toLocaleString("en-US")} KWD</p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">{t('obligations.paidSoFar')}</p>
                      <p className="font-bold text-green-600">{(obligation.paid_amount || 0).toLocaleString("en-US")} KWD</p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">{t('obligations.remainingToPay')}</p>
                      <p className="font-bold text-orange-600">{remaining.toLocaleString("en-US")} KWD</p>
                    </div>
                  </div>
                  <div>
                    <Label>{t('obligations.paymentAmount')}</Label>
                    <Input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder={`Max: ${remaining.toLocaleString("en-US")} KWD`}
                      max={remaining}
                      className="mt-2"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleAddPayment} className="gap-2">
              <CreditCard className="h-4 w-4" />
              {t('obligations.addPayment')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

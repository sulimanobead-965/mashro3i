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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <Card className="bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.total')}</p>
              <p className="text-2xl font-bold">{totalObligations.toLocaleString("en-US")} KWD</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.paid')}</p>
              <p className="text-2xl font-bold text-green-600">{totalPaidAmount.toLocaleString("en-US")} KWD</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/50">
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">{t('obligations.remaining')}</p>
              <p className="text-2xl font-bold text-orange-600">{totalRemainingAmount.toLocaleString("en-US")} KWD</p>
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
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 p-4 border rounded-lg bg-muted/30">
            <div>
              <Label>{t('obligations.category')}</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger><SelectValue placeholder={t('common.selectCategory')} /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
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
            <div className="flex items-end gap-2">
              <Button onClick={handleAdd} size="sm"><Check className="h-4 w-4" /></Button>
              <Button onClick={resetForm} variant="outline" size="sm"><X className="h-4 w-4" /></Button>
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={filteredObligations.length > 0 && filteredObligations.every(o => selectedIds.includes(o.id))}
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              <TableHead>{t('obligations.category')}</TableHead>
              <TableHead>{t('obligations.description')}</TableHead>
              <TableHead>{t('obligations.amount')}</TableHead>
              <TableHead>{t('obligations.paidAmount')}</TableHead>
              <TableHead>{t('obligations.remainingAmount')}</TableHead>
              <TableHead>{t('obligations.dueDate')}</TableHead>
              <TableHead>{t('obligations.status')}</TableHead>
              <TableHead>{t('obligations.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredObligations.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                  {hasFilters ? t('obligations.noMatches') : t('common.noData')}
                </TableCell>
              </TableRow>
            )}
            {filteredObligations.map((obligation) => (
              <TableRow key={obligation.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedIds.includes(obligation.id)}
                    onCheckedChange={() => toggleSelect(obligation.id)}
                  />
                </TableCell>
                {editingId === obligation.id ? (
                  <>
                    <TableCell>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell><Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} /></TableCell>
                    <TableCell><Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} /></TableCell>
                    <TableCell><Input type="number" value={formData.paid_amount} onChange={(e) => setFormData({ ...formData, paid_amount: e.target.value })} /></TableCell>
                    <TableCell className="text-muted-foreground">-</TableCell>
                    <TableCell><Input type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} /></TableCell>
                    <TableCell>
                      <Select value={formData.status} onValueChange={handleStatusChange}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {statuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button size="sm" onClick={() => handleUpdate(obligation.id)}><Check className="h-4 w-4" /></Button>
                      <Button size="sm" variant="outline" onClick={resetForm}><X className="h-4 w-4" /></Button>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>{obligation.category}</TableCell>
                    <TableCell>{obligation.description}</TableCell>
                    <TableCell>{obligation.amount.toLocaleString("en-US")} KWD</TableCell>
                    <TableCell className="text-green-600">{(obligation.paid_amount || 0).toLocaleString("en-US")} KWD</TableCell>
                    <TableCell className="text-orange-600">{(obligation.amount - (obligation.paid_amount || 0)).toLocaleString("en-US")} KWD</TableCell>
                    <TableCell>{obligation.due_date || "-"}</TableCell>
                    <TableCell>
                      {(() => {
                        const status = getObligationStatus(obligation);
                        return (
                          <span className={`px-2 py-1 rounded text-sm whitespace-nowrap ${
                            status === "paid" ? "bg-green-100 text-green-800" :
                            status === "overdue" ? "bg-red-100 text-red-800" :
                            status === "unpaid" ? "bg-gray-100 text-gray-800" :
                            "bg-yellow-100 text-yellow-800"
                          }`}>
                            {statuses.find(s => s.value === status)?.label}
                          </span>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openPaymentDialog(obligation.id)}
                        title={t('obligations.addPayment')}
                        disabled={getObligationStatus(obligation) === "paid"}
                      >
                        <CreditCard className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => startEdit(obligation)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => confirmDelete(obligation.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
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

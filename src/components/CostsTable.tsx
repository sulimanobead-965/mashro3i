import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Trash2, Pencil, Search, Filter, FileText } from "lucide-react";
import jsPDF from "jspdf";
import logoImage from "@/assets/mashro3i-logo.png";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCategoryNames } from "@/hooks/use-categories";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Cost {
  id: string;
  name: string;
  value: number;
  date: string;
  category: string;
}

interface CostsTableProps {
  costs: Cost[];
  onUpdate: () => void;
}

export const CostsTable = ({ costs, onUpdate }: CostsTableProps) => {
  const { t, dir, language } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [editingCost, setEditingCost] = useState<Cost | null>(null);
  const [editForm, setEditForm] = useState({ name: "", value: 0, date: "", category: "" });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingCategory, setIsUpdatingCategory] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [pendingCategory, setPendingCategory] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const defaultCategories = useCategoryNames();

  // Merge Settings categories with any custom categories from existing costs
  const allCategories = Array.from(new Set([
    ...defaultCategories,
    ...costs.map(c => c.category).filter(Boolean),
  ]));

  const filteredCosts = costs.filter((cost) => {
    const matchesSearch =
      cost.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cost.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "" || categoryFilter === "all" || cost.category === categoryFilter;

    // Date range filter
    const costDate = new Date(cost.date);
    const matchesStartDate = startDate === "" || costDate >= new Date(startDate);
    const matchesEndDate = endDate === "" || costDate <= new Date(endDate);

    const matchesMinValue = minValue === "" || cost.value >= parseFloat(minValue);
    const matchesMaxValue = maxValue === "" || cost.value <= parseFloat(maxValue);
    return matchesSearch && matchesCategory && matchesStartDate && matchesEndDate && matchesMinValue && matchesMaxValue;
  });

  const categories = Array.from(new Set(costs.map(c => c.category)));
  const activeFilterCount = [
    categoryFilter && categoryFilter !== "all",
    startDate,
    endDate,
    minValue,
    maxValue,
  ].filter(Boolean).length;

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("construction_costs")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error(t('error.deleteFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.deleted'));
    setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
    onUpdate();
  };

  const handleEdit = (cost: Cost) => {
    setEditingCost(cost);
    setEditForm({
      name: cost.name,
      value: cost.value,
      date: cost.date,
      category: cost.category,
    });
  };

  const handleUpdate = async () => {
    if (!editingCost) return;

    const { error } = await supabase
      .from("construction_costs")
      .update({
        name: editForm.name,
        value: editForm.value,
        date: editForm.date,
        category: editForm.category,
      })
      .eq("id", editingCost.id);

    if (error) {
      toast.error(t('error.updateFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.updated'));
    setEditingCost(null);
    onUpdate();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    if (language === 'en') {
      return date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const months = [
      "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
      "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const highlightSearch = (text: string) => {
    if (!searchTerm.trim()) return text;
    const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === searchTerm.toLowerCase() ? (
        <span key={i} className="text-destructive font-bold">{part}</span>
      ) : (
        <span key={i}>{part}</span>
      )
    );
  };


  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setStartDate("");
    setEndDate("");
    setMinValue("");
    setMaxValue("");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCosts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCosts.map(c => c.id));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      toast.error(t('error.noItemsSelected'));
      return;
    }

    setIsDeleting(true);
    const { error } = await supabase
      .from("construction_costs")
      .delete()
      .in("id", selectedIds);

    setIsDeleting(false);

    if (error) {
      toast.error(t('error.deleteFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.deleted'));
    setSelectedIds([]);
    onUpdate();
  };

  const openCategoryDialog = () => {
    if (selectedIds.length === 0) {
      toast.error(t('error.noItemsSelected'));
      return;
    }
    setPendingCategory("");
    setShowCategoryDialog(true);
  };

  const confirmUpdateCategory = async () => {
    if (!pendingCategory.trim()) {
      toast.error(t('error.enterCategory'));
      return;
    }

    setIsUpdatingCategory(true);
    const { error } = await supabase
      .from("construction_costs")
      .update({ category: pendingCategory.trim() })
      .in("id", selectedIds);

    setIsUpdatingCategory(false);
    setShowCategoryDialog(false);

    if (error) {
      toast.error(t('error.updateFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.updated'));
    setSelectedIds([]);
    setPendingCategory("");
    onUpdate();
  };

  const confirmDeleteSelected = async () => {
    setIsDeleting(true);
    const { error } = await supabase
      .from("construction_costs")
      .delete()
      .in("id", selectedIds);

    setIsDeleting(false);
    setShowDeleteConfirm(false);

    if (error) {
      toast.error(t('error.deleteFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.deleted'));
    setSelectedIds([]);
    onUpdate();
  };

  const handleExportFilteredPDF = async () => {
    if (filteredCosts.length === 0) {
      toast.error("لا توجد نتائج للتصدير");
      return;
    }
    try {
      toast.info("جاري إنشاء ملف PDF...");
      const total = filteredCosts.reduce((s, c) => s + c.value, 0);

      const filterChips: string[] = [];
      if (searchTerm) filterChips.push(`بحث: "${searchTerm}"`);
      if (categoryFilter && categoryFilter !== "" && categoryFilter !== "all") filterChips.push(`الفئة: ${categoryFilter}`);
      if (startDate) filterChips.push(`من: ${startDate}`);
      if (endDate) filterChips.push(`إلى: ${endDate}`);
      if (minValue) filterChips.push(`حد أدنى: ${minValue}`);
      if (maxValue) filterChips.push(`حد أعلى: ${maxValue}`);

      const container = document.createElement("div");
      container.style.cssText = `position: fixed; left: -9999px; top: 0; width: 800px; background: white; padding: 40px; direction: rtl; text-align: right;`;
      container.innerHTML = `
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&display=swap');
          * { font-family: 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif !important; }
          h1 { font-size: 26px; color: #A8701A; margin: 0; font-weight: 700; }
          h2 { font-size: 18px; color: #A8701A; margin: 20px 0 12px 0; border-bottom: 2px solid #A8701A; padding-bottom: 6px; }
          .summary { background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
          .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 16px 0; }
          .chip { background: #FBEFD5; color: #7A4E12; padding: 4px 10px; border-radius: 999px; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th { background: #A8701A; color: white; padding: 10px 8px; font-size: 13px; font-weight: 600; }
          td { padding: 9px 8px; font-size: 12px; border-bottom: 1px solid #e5e7eb; }
          tr:nth-child(even) { background: #f9fafb; }
          .total-row { font-weight: 700; background: #FBEFD5 !important; }
          .footer { text-align: center; margin-top: 30px; font-size: 11px; color: #6b7280; }
        </style>
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="${logoImage}" alt="logo" style="max-width: 120px; height: auto; margin-bottom: 10px;" />
          <h1>نتائج البحث في التكاليف</h1>
        </div>
        ${filterChips.length > 0 ? `<div><strong>الفلاتر المطبقة:</strong><div class="chips">${filterChips.map(c => `<span class="chip">${c}</span>`).join("")}</div></div>` : ""}
        <div class="summary">
          <p style="margin:4px 0;"><strong>عدد النتائج:</strong> ${filteredCosts.length} من أصل ${costs.length}</p>
          <p style="margin:4px 0;"><strong>إجمالي القيمة:</strong> ${formatCurrency(total)} د.ك</p>
        </div>
        <h2>التفاصيل</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>البند</th>
              <th>الفئة</th>
              <th>القيمة</th>
              <th>التاريخ</th>
            </tr>
          </thead>
          <tbody>
            ${filteredCosts.map((c, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${c.name}</td>
                <td>${c.category}</td>
                <td>${formatCurrency(c.value)} د.ك</td>
                <td>${formatDate(c.date)}</td>
              </tr>
            `).join("")}
            <tr class="total-row">
              <td></td>
              <td>الإجمالي</td>
              <td></td>
              <td>${formatCurrency(total)} د.ك</td>
              <td></td>
            </tr>
          </tbody>
        </table>
        <div class="footer">تم إنشاء التقرير بتاريخ ${formatDate(new Date().toISOString())}</div>
      `;
      document.body.appendChild(container);
      await document.fonts.ready;
      await new Promise(r => setTimeout(r, 400));

      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(container, { scale: 2, useCORS: true, allowTaint: true, backgroundColor: "#ffffff" });
      document.body.removeChild(container);

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pageHeight = pdfHeight - 20;

      if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      } else {
        let heightLeft = imgHeight;
        let position = 10;
        pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        while (heightLeft > 0) {
          position = heightLeft - imgHeight + 10;
          pdf.addPage();
          pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
      }
      pdf.save(`نتائج-البحث-${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("تم تصدير ملف PDF بنجاح");
    } catch (e) {
      console.error(e);
      toast.error("فشل تصدير ملف PDF");
    }
  };

  return (
    <Card dir={dir}>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-2xl">{t('costs.table.title')}</CardTitle>
          <div className="flex gap-2 flex-wrap items-center">
            {selectedIds.length > 0 && (
              <>
                <Button
                  onClick={openCategoryDialog}
                  variant="outline"
                  className="gap-2"
                  disabled={isUpdatingCategory}
                >
                  <Pencil className="h-4 w-4" />
                  {t('costs.editCategory')} ({selectedIds.length})
                </Button>
                <Button
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="destructive"
                  className="gap-2"
                  disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4" />
                  {t('costs.deleteSelected')} ({selectedIds.length})
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" style={{ [dir === 'rtl' ? 'right' : 'left']: 14 }} aria-hidden="true" />
              <Input
                id="search"
                aria-label={t('costs.search')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('costs.search.placeholder')}
                className={`h-11 rounded-full ${dir === 'rtl' ? 'pr-10' : 'pl-10'}`}
              />
            </div>
            <Button
              type="button"
              variant={showFilters || activeFilterCount > 0 ? "default" : "outline"}
              className="h-11 shrink-0 gap-2 rounded-full px-4"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              <Filter className="h-4 w-4" />
              {t('costs.filters')}
              {activeFilterCount > 0 && <span className="rounded-full bg-background/80 px-1.5 text-xs text-foreground">{activeFilterCount}</span>}
            </Button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl border bg-muted/30 p-3">
              <div className="col-span-2 space-y-1">
                <Label htmlFor="category-filter" className="text-xs text-muted-foreground">{t('costs.category')}</Label>
                <Select value={categoryFilter || "all"} onValueChange={setCategoryFilter}>
                  <SelectTrigger id="category-filter" className="h-11" dir={dir}>
                    <SelectValue placeholder={t('costs.allCategories')} />
                  </SelectTrigger>
                  <SelectContent dir={dir}>
                    <SelectItem value="all">{t('costs.allCategories')}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="start-date" className="text-xs text-muted-foreground">{t('costs.fromDate')}</Label>
                <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-11" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="end-date" className="text-xs text-muted-foreground">{t('costs.toDate')}</Label>
                <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-11" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="min-value" className="text-xs text-muted-foreground">{t('costs.minValue')}</Label>
                <Input id="min-value" type="number" inputMode="decimal" value={minValue} onChange={(e) => setMinValue(e.target.value)} placeholder="0" className="h-11" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="max-value" className="text-xs text-muted-foreground">{t('costs.maxValue')}</Label>
                <Input id="max-value" type="number" inputMode="decimal" value={maxValue} onChange={(e) => setMaxValue(e.target.value)} placeholder="0" className="h-11" />
              </div>
              <Button onClick={clearFilters} variant="outline" className="h-11 rounded-full">{t('costs.clearFilters')}</Button>
              <Button onClick={handleExportFilteredPDF} className="h-11 gap-2 rounded-full" disabled={filteredCosts.length === 0}>
                <FileText className="h-4 w-4" />
                PDF
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1 rounded-2xl bg-muted/50 p-3">
            <span className="text-xs text-muted-foreground">{t('costs.displayedItems')}</span>
            <span className="text-lg font-bold">{filteredCosts.length}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl bg-muted/50 p-3">
            <span className="text-xs text-muted-foreground">{t('costs.totalItems')}</span>
            <span className="text-lg font-bold">{costs.length}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl bg-accent p-3">
            <span className="text-xs text-muted-foreground">{t('costs.grandTotal')}</span>
            <span className="whitespace-nowrap text-base font-bold leading-tight sm:text-lg" dir="ltr" style={{ textAlign: dir === 'rtl' ? 'right' : 'left' }}>{formatCurrency(filteredCosts.reduce((sum, cost) => sum + cost.value, 0))}</span>
          </div>
        </div>

        {filteredCosts.length > 0 && (
          <label className="mb-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Checkbox
              checked={filteredCosts.length > 0 && selectedIds.length === filteredCosts.length}
              onCheckedChange={toggleSelectAll}
            />
            {t('costs.selectAll')}
          </label>
        )}

        {filteredCosts.length === 0 ? (
          <p className="rounded-2xl border bg-muted/30 p-8 text-center text-muted-foreground">{t('costs.noData')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredCosts.map((cost) => {
              const selected = selectedIds.includes(cost.id);
              return (
                <div
                  key={cost.id}
                  className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 shadow-sm transition-colors ${selected ? "border-primary bg-accent/60" : "bg-card"}`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={selected}
                      onCheckedChange={() => toggleSelect(cost.id)}
                      aria-label={cost.name}
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold leading-snug text-foreground">{highlightSearch(cost.name)}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-foreground/80">{highlightSearch(cost.category)}</span>
                        <span>{formatDate(cost.date)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t pt-3">
                    <span className="whitespace-nowrap text-xl font-bold text-foreground" dir="ltr">{formatCurrency(cost.value)} <span className="text-sm font-medium text-muted-foreground">د.ك</span></span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full" onClick={() => handleEdit(cost)} aria-label={t('costs.edit')}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full text-destructive hover:text-destructive" onClick={() => handleDelete(cost.id)} aria-label={t('common.delete')}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={!!editingCost} onOpenChange={() => setEditingCost(null)}>
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>{t('costs.editItem')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">{t('costs.item')}</Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                dir={dir}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-value">{t('costs.value')}</Label>
              <Input
                id="edit-value"
                type="number"
                value={editForm.value}
                onChange={(e) => setEditForm({ ...editForm, value: parseFloat(e.target.value) })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-date">{t('costs.date')}</Label>
              <Input
                id="edit-date"
                type="date"
                value={editForm.date}
                onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-category">{t('costs.category')}</Label>
              <Select
                value={editForm.category}
                onValueChange={(value) => setEditForm({ ...editForm, category: value })}
              >
                <SelectTrigger id="edit-category" dir={dir}>
                  <SelectValue placeholder={t('costs.category')} />
                </SelectTrigger>
                <SelectContent dir={dir} className="bg-background z-50">
                  {allCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCost(null)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleUpdate}>
              {t('costs.saveChanges')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('costs.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('costs.deleteWarning').replace('{count}', selectedIds.length.toString())}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSelected} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('costs.confirmDeleteBtn')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Category Update Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>{t('costs.updateCategory.title')} ({selectedIds.length})</DialogTitle>
            <DialogDescription>
              {t('costs.updateCategory.description')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('costs.selectFromList')}</Label>
              <Select value={pendingCategory} onValueChange={setPendingCategory}>
                <SelectTrigger dir={dir}>
                  <SelectValue placeholder={t('costs.selectCategory')} />
                </SelectTrigger>
                <SelectContent dir={dir} className="bg-background">
                  {allCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('costs.orWriteNew')}</Label>
              <Input
                value={pendingCategory}
                onChange={(e) => setPendingCategory(e.target.value)}
                placeholder={t('costs.writeCategoryName')}
                dir={dir}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowCategoryDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={confirmUpdateCategory} disabled={isUpdatingCategory || !pendingCategory.trim()}>
              {t('costs.confirmUpdate')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

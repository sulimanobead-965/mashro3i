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

  const defaultCategories = [
    "راتب الحارس",
    "حديد",
    "رمل",
    "خرسانة",
    "طابوق",
    "التهوية والغاز",
    "الكهرباء",
    "الحفر والدفن",
    "مواد بناء",
    "الماء",
    "الإشراف",
    "المكتب الهندسي",
    "المقاول",
    "الصحي",
    "التكييف",
    "أخرى",
  ];

  // Merge default categories with any custom categories from existing costs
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
    setSelectedIds(prev => prev.filter(id => id !== id));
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
          h1 { font-size: 26px; color: #2563eb; margin: 0; font-weight: 700; }
          h2 { font-size: 18px; color: #2563eb; margin: 20px 0 12px 0; border-bottom: 2px solid #2563eb; padding-bottom: 6px; }
          .summary { background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
          .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 16px 0; }
          .chip { background: #dbeafe; color: #1e40af; padding: 4px 10px; border-radius: 999px; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th { background: #2563eb; color: white; padding: 10px 8px; font-size: 13px; font-weight: 600; }
          td { padding: 9px 8px; font-size: 12px; border-bottom: 1px solid #e5e7eb; }
          tr:nth-child(even) { background: #f9fafb; }
          .total-row { font-weight: 700; background: #dbeafe !important; }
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

        <div className="space-y-4 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                {t('costs.search')}
              </Label>
              <Input
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('costs.search.placeholder')}
                dir={dir}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category-filter" className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                {t('costs.category')}
              </Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id="category-filter" dir={dir}>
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

            <div className="space-y-2">
              <Label htmlFor="start-date">{t('costs.fromDate')}</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">{t('costs.toDate')}</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="min-value">{t('costs.minValue')}</Label>
              <Input
                id="min-value"
                type="number"
                value={minValue}
                onChange={(e) => setMinValue(e.target.value)}
                placeholder="0.00"
                dir="ltr"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="max-value">{t('costs.maxValue')}</Label>
              <Input
                id="max-value"
                type="number"
                value={maxValue}
                onChange={(e) => setMaxValue(e.target.value)}
                placeholder="0.00"
                dir="ltr"
              />
            </div>

            <div className="flex items-end">
              <Button onClick={clearFilters} variant="outline" className="w-full">
                {t('costs.clearFilters')}
              </Button>
            </div>

            <div className="flex items-end">
              <Button
                onClick={handleExportFilteredPDF}
                variant="default"
                className="w-full gap-2"
                disabled={filteredCosts.length === 0}
              >
                <FileText className="h-4 w-4" />
                تصدير النتائج PDF
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table dir={dir}>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">
                  <Checkbox
                    checked={filteredCosts.length > 0 && selectedIds.length === filteredCosts.length}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-semibold`}>{t('costs.item')}</TableHead>
                <TableHead className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-semibold`}>{t('costs.value')}</TableHead>
                <TableHead className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-semibold`}>{t('costs.date')}</TableHead>
                <TableHead className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-semibold`}>{t('costs.category')}</TableHead>
                <TableHead className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-semibold`}>{t('costs.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCosts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {t('costs.noData')}
                  </TableCell>
                </TableRow>
              ) : (
                filteredCosts.map((cost) => (
                  <TableRow key={cost.id} className={selectedIds.includes(cost.id) ? "bg-muted/50" : ""}>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={selectedIds.includes(cost.id)}
                        onCheckedChange={() => toggleSelect(cost.id)}
                      />
                    </TableCell>
                    <TableCell className={`${dir === 'rtl' ? 'text-right' : 'text-left'} font-medium`}>{highlightSearch(cost.name)}</TableCell>
                    <TableCell className={dir === 'rtl' ? 'text-right' : 'text-left'} dir="ltr">{formatCurrency(cost.value)} KWD</TableCell>
                    <TableCell className={dir === 'rtl' ? 'text-right' : 'text-left'}>{formatDate(cost.date)}</TableCell>
                    <TableCell className={dir === 'rtl' ? 'text-right' : 'text-left'}>{highlightSearch(cost.category)}</TableCell>
                    <TableCell className={dir === 'rtl' ? 'text-right' : 'text-left'}>
                      <div className={`flex gap-2 ${dir === 'rtl' ? 'justify-end' : 'justify-start'}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(cost)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(cost.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="mt-6 p-4 bg-muted/50 rounded-lg" dir={dir}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-semibold">{t('costs.displayedItems')}: </span>
              <span dir="ltr">{filteredCosts.length}</span>
            </div>
            <div>
              <span className="font-semibold">{t('costs.totalItems')}: </span>
              <span dir="ltr">{costs.length}</span>
            </div>
            <div>
              <span className="font-semibold">{t('costs.grandTotal')}: </span>
              <span dir="ltr">{formatCurrency(filteredCosts.reduce((sum, cost) => sum + cost.value, 0))} KWD</span>
            </div>
          </div>
        </div>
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

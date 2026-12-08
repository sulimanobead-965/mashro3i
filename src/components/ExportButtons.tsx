import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet, FileText, ChevronDown, Share2, MessageCircle, Calendar, Filter, Check } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoImage from '@/assets/mashro3i-logo.png';
import { useState, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { renderHtmlToPdf } from "@/lib/pdfRender";
import { ar } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getObligationStatus } from "@/lib/obligationStatus";
interface Cost {
  id: string;
  name: string;
  value: number;
  date: string;
  category: string;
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

interface ExportButtonsProps {
  costs: Cost[];
  obligations?: Obligation[];
  assets?: Asset[];
  title?: string;
  projectName?: string;
}

const statuses: Record<string, string> = {
  unpaid: "Unpaid",
  pending: "Partially Paid",
  paid: "Paid",
  overdue: "Overdue",
};

// Translation dictionaries for Arabic to English
const categoryTranslations: Record<string, string> = {
  // Cost categories
  'مواد البناء': 'Building Materials',
  'أجور العمال': 'Labor Wages',
  'معدات': 'Equipment',
  'كهرباء': 'Electricity',
  'سباكة': 'Plumbing',
  'نجارة': 'Carpentry',
  'دهانات': 'Paints',
  'تكييف': 'Air Conditioning',
  'أثاث': 'Furniture',
  'تشطيبات': 'Finishing',
  'هيكل': 'Structure',
  'أساسات': 'Foundations',
  'واجهات': 'Facades',
  'أرضيات': 'Flooring',
  'سيراميك': 'Ceramics',
  'رخام': 'Marble',
  'ألمنيوم': 'Aluminum',
  'زجاج': 'Glass',
  'أبواب': 'Doors',
  'نوافذ': 'Windows',
  'مصاعد': 'Elevators',
  'حديد': 'Steel',
  'خرسانة': 'Concrete',
  'عزل': 'Insulation',
  'صرف صحي': 'Sewage',
  'تصميم': 'Design',
  'استشارات': 'Consulting',
  'رسوم': 'Fees',
  'تراخيص': 'Licenses',
  'أخرى': 'Other',
  'متنوع': 'Miscellaneous',
  // Obligation categories
  'مقاول': 'Contractor',
  'مورد': 'Supplier',
  'استشاري': 'Consultant',
  'حكومة': 'Government',
  'بنك': 'Bank',
  'إيجار': 'Rent',
  'خدمات': 'Services',
};

const assetTypeTranslations: Record<string, string> = {
  'عقار': 'Real Estate',
  'أرض': 'Land',
  'مبنى': 'Building',
  'سيارة': 'Vehicle',
  'معدات': 'Equipment',
  'أثاث': 'Furniture',
  'أجهزة': 'Devices',
  'آلات': 'Machinery',
  'مخزون': 'Inventory',
  'أخرى': 'Other',
};

// Function to translate Arabic text to English
const translateToEnglish = (text: string, dictionary: Record<string, string>): string => {
  if (!text) return text;
  // Check exact match first
  if (dictionary[text]) return dictionary[text];
  // Check if any key is contained in the text
  for (const [arabic, english] of Object.entries(dictionary)) {
    if (text.includes(arabic)) {
      return text.replace(arabic, english);
    }
  }
  // Return original if no translation found (will show as-is)
  return text;
};

type ReportType = 'all' | 'costs' | 'obligations' | 'assets';

const reportTypeLabels: Record<ReportType, string> = {
  all: 'جميع التقارير',
  costs: 'التكاليف فقط',
  obligations: 'الالتزامات فقط',
  assets: 'الأصول فقط',
};

type ExportFormat = 'text' | 'excel' | 'pdf' | 'whatsapp';

const exportFormatLabels: Record<ExportFormat, string> = {
  text: 'نص',
  excel: 'Excel',
  pdf: 'PDF',
  whatsapp: 'WhatsApp',
};

export const ExportButtons = ({ costs, obligations = [], assets = [], title = "تقرير المشروع", projectName = "مشروعي" }: ExportButtonsProps) => {
  const [selectedReportType, setSelectedReportType] = useState<ReportType>('all');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [isItemSelectorOpen, setIsItemSelectorOpen] = useState(false);
  
  // Selected items state
  const [selectedCostIds, setSelectedCostIds] = useState<Set<string>>(new Set());
  const [selectedObligationIds, setSelectedObligationIds] = useState<Set<string>>(new Set());
  const [selectedAssetIds, setSelectedAssetIds] = useState<Set<string>>(new Set());
  const [useItemSelection, setUseItemSelection] = useState(false);

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const months = [
      "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
      "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const filterByDateRange = <T extends { date?: string; due_date?: string | null; purchase_date?: string | null }>(
    items: T[],
    dateField: 'date' | 'due_date' | 'purchase_date'
  ): T[] => {
    if (!startDate && !endDate) return items;
    
    return items.filter(item => {
      const itemDateStr = item[dateField];
      if (!itemDateStr) return true; // Include items without dates
      
      const itemDate = new Date(itemDateStr);
      if (startDate && itemDate < startDate) return false;
      if (endDate && itemDate > endDate) return false;
      return true;
    });
  };

  const getFilteredData = () => {
    let filteredCosts = filterByDateRange(costs, 'date');
    let filteredObligations = filterByDateRange(obligations, 'due_date');
    let filteredAssets = filterByDateRange(assets, 'purchase_date');

    // Apply item selection filter if enabled
    if (useItemSelection) {
      if (selectedCostIds.size > 0) {
        filteredCosts = filteredCosts.filter(c => selectedCostIds.has(c.id));
      } else {
        filteredCosts = [];
      }
      if (selectedObligationIds.size > 0) {
        filteredObligations = filteredObligations.filter(o => selectedObligationIds.has(o.id));
      } else {
        filteredObligations = [];
      }
      if (selectedAssetIds.size > 0) {
        filteredAssets = filteredAssets.filter(a => selectedAssetIds.has(a.id));
      } else {
        filteredAssets = [];
      }
    }

    switch (selectedReportType) {
      case 'costs':
        return { costs: filteredCosts, obligations: [], assets: [] };
      case 'obligations':
        return { costs: [], obligations: filteredObligations, assets: [] };
      case 'assets':
        return { costs: [], obligations: [], assets: filteredAssets };
      default:
        return { costs: filteredCosts, obligations: filteredObligations, assets: filteredAssets };
    }
  };

  // Toggle all items of a type
  const toggleAllCosts = (checked: boolean) => {
    if (checked) {
      setSelectedCostIds(new Set(costs.map(c => c.id)));
    } else {
      setSelectedCostIds(new Set());
    }
  };

  const toggleAllObligations = (checked: boolean) => {
    if (checked) {
      setSelectedObligationIds(new Set(obligations.map(o => o.id)));
    } else {
      setSelectedObligationIds(new Set());
    }
  };

  const toggleAllAssets = (checked: boolean) => {
    if (checked) {
      setSelectedAssetIds(new Set(assets.map(a => a.id)));
    } else {
      setSelectedAssetIds(new Set());
    }
  };

  // Toggle single item
  const toggleCost = (id: string, checked: boolean) => {
    const newSet = new Set(selectedCostIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedCostIds(newSet);
  };

  const toggleObligation = (id: string, checked: boolean) => {
    const newSet = new Set(selectedObligationIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedObligationIds(newSet);
  };

  const toggleAsset = (id: string, checked: boolean) => {
    const newSet = new Set(selectedAssetIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedAssetIds(newSet);
  };

  // Get selected counts
  const totalSelectedItems = selectedCostIds.size + selectedObligationIds.size + selectedAssetIds.size;

  // Get unique categories
  const costCategories = useMemo(() => {
    const categories = new Map<string, Cost[]>();
    costs.forEach(cost => {
      if (!categories.has(cost.category)) {
        categories.set(cost.category, []);
      }
      categories.get(cost.category)!.push(cost);
    });
    return categories;
  }, [costs]);

  const obligationCategories = useMemo(() => {
    const categories = new Map<string, Obligation[]>();
    obligations.forEach(obligation => {
      if (!categories.has(obligation.category)) {
        categories.set(obligation.category, []);
      }
      categories.get(obligation.category)!.push(obligation);
    });
    return categories;
  }, [obligations]);

  const assetTypes = useMemo(() => {
    const types = new Map<string, Asset[]>();
    assets.forEach(asset => {
      if (!types.has(asset.type)) {
        types.set(asset.type, []);
      }
      types.get(asset.type)!.push(asset);
    });
    return types;
  }, [assets]);

  // Toggle category selection
  const toggleCostCategory = (category: string, checked: boolean) => {
    const categoryItems = costCategories.get(category) || [];
    const newSet = new Set(selectedCostIds);
    categoryItems.forEach(item => {
      if (checked) {
        newSet.add(item.id);
      } else {
        newSet.delete(item.id);
      }
    });
    setSelectedCostIds(newSet);
  };

  const toggleObligationCategory = (category: string, checked: boolean) => {
    const categoryItems = obligationCategories.get(category) || [];
    const newSet = new Set(selectedObligationIds);
    categoryItems.forEach(item => {
      if (checked) {
        newSet.add(item.id);
      } else {
        newSet.delete(item.id);
      }
    });
    setSelectedObligationIds(newSet);
  };

  const toggleAssetType = (type: string, checked: boolean) => {
    const typeItems = assetTypes.get(type) || [];
    const newSet = new Set(selectedAssetIds);
    typeItems.forEach(item => {
      if (checked) {
        newSet.add(item.id);
      } else {
        newSet.delete(item.id);
      }
    });
    setSelectedAssetIds(newSet);
  };

  // Check if all items in a category are selected
  const isCostCategorySelected = (category: string) => {
    const categoryItems = costCategories.get(category) || [];
    return categoryItems.length > 0 && categoryItems.every(item => selectedCostIds.has(item.id));
  };

  const isObligationCategorySelected = (category: string) => {
    const categoryItems = obligationCategories.get(category) || [];
    return categoryItems.length > 0 && categoryItems.every(item => selectedObligationIds.has(item.id));
  };

  const isAssetTypeSelected = (type: string) => {
    const typeItems = assetTypes.get(type) || [];
    return typeItems.length > 0 && typeItems.every(item => selectedAssetIds.has(item.id));
  };

  const clearItemSelection = () => {
    setSelectedCostIds(new Set());
    setSelectedObligationIds(new Set());
    setSelectedAssetIds(new Set());
    setUseItemSelection(false);
  };

  const applyItemSelection = () => {
    if (totalSelectedItems === 0) {
      toast.error("يرجى تحديد عنصر واحد على الأقل");
      return;
    }
    setUseItemSelection(true);
    setIsItemSelectorOpen(false);
    toast.success(`تم تحديد ${totalSelectedItems} عنصر للتصدير`);
  };

  const handleExportText = () => {
    const data = getFilteredData();
    let textContent = `🏗️ ${projectName}\n`;
    textContent += "=".repeat(60) + "\n";
    textContent += `${title}\n`;
    textContent += "=".repeat(60) + "\n\n";
    
    // Costs section
    if (data.costs.length > 0) {
      textContent += "📊 التكاليف\n";
      textContent += "-".repeat(40) + "\n";
      textContent += `إجمالي عدد البنود: ${data.costs.length}\n`;
      textContent += `إجمالي التكاليف: ${formatCurrency(data.costs.reduce((sum, cost) => sum + cost.value, 0))} KWD\n\n`;

      data.costs.forEach((cost, index) => {
        textContent += `${index + 1}. ${cost.name}\n`;
        textContent += `   الفئة: ${cost.category}\n`;
        textContent += `   القيمة: ${formatCurrency(cost.value)} KWD\n`;
        textContent += `   التاريخ: ${formatDate(cost.date)}\n`;
        textContent += "-".repeat(40) + "\n";
      });
    }

    // Obligations section
    if (data.obligations.length > 0) {
      textContent += "\n" + "=".repeat(60) + "\n\n";
      textContent += "📋 الالتزامات\n";
      textContent += "-".repeat(40) + "\n";
      const totalObligations = data.obligations.reduce((sum, o) => sum + o.amount, 0);
      const totalPaid = data.obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
      textContent += `إجمالي الالتزامات: ${formatCurrency(totalObligations)} KWD\n`;
      textContent += `المدفوع: ${formatCurrency(totalPaid)} KWD\n`;
      textContent += `المتبقي: ${formatCurrency(totalObligations - totalPaid)} KWD\n\n`;

      data.obligations.forEach((o, index) => {
        textContent += `${index + 1}. ${o.description}\n`;
        textContent += `   الفئة: ${o.category}\n`;
        textContent += `   المبلغ: ${formatCurrency(o.amount)} KWD\n`;
        textContent += `   المدفوع: ${formatCurrency(o.paid_amount || 0)} KWD\n`;
        textContent += `   المتبقي: ${formatCurrency(o.amount - (o.paid_amount || 0))} KWD\n`;
        textContent += `   الحالة: ${statuses[getObligationStatus(o)]}\n`;
        textContent += `   تاريخ الاستحقاق: ${o.due_date || "-"}\n`;
        textContent += "-".repeat(40) + "\n";
      });
    }

    // Assets section
    if (data.assets.length > 0) {
      textContent += "\n" + "=".repeat(60) + "\n\n";
      textContent += "🏢 الأصول\n";
      textContent += "-".repeat(40) + "\n";
      const totalAssets = data.assets.reduce((sum, a) => sum + a.value, 0);
      textContent += `إجمالي قيمة الأصول: ${formatCurrency(totalAssets)} KWD\n`;
      textContent += `عدد الأصول: ${data.assets.length}\n\n`;

      data.assets.forEach((asset, index) => {
        textContent += `${index + 1}. ${asset.name}\n`;
        textContent += `   النوع: ${asset.type}\n`;
        textContent += `   القيمة: ${formatCurrency(asset.value)} KWD\n`;
        textContent += `   تاريخ الشراء: ${asset.purchase_date || "-"}\n`;
        textContent += `   ملاحظات: ${asset.notes || "-"}\n`;
        textContent += "-".repeat(40) + "\n";
      });
    }

    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title}-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("تم تصدير البيانات بنجاح");
  };

  const handleExportExcel = () => {
    const data = getFilteredData();
    const workbook = XLSX.utils.book_new();

    // Costs sheet
    if (data.costs.length > 0) {
      const costsData = data.costs.map((cost, index) => ({
        '#': index + 1,
        'البند': cost.name,
        'الفئة': cost.category,
        'القيمة (KWD)': cost.value,
        'التاريخ': formatDate(cost.date),
      }));

      costsData.push({
        '#': '' as any,
        'البند': 'الإجمالي',
        'الفئة': '',
        'القيمة (KWD)': data.costs.reduce((sum, cost) => sum + cost.value, 0),
        'التاريخ': '',
      });

      const costsSheet = XLSX.utils.json_to_sheet(costsData);
      costsSheet['!cols'] = [
        { wch: 5 },
        { wch: 30 },
        { wch: 20 },
        { wch: 15 },
        { wch: 15 },
      ];
      XLSX.utils.book_append_sheet(workbook, costsSheet, 'التكاليف');
    }

    // Obligations sheet
    if (data.obligations.length > 0) {
      const obligationsData = data.obligations.map((o, index) => ({
        '#': index + 1,
        'الوصف': o.description,
        'الفئة': o.category,
        'المبلغ (KWD)': o.amount,
        'المدفوع (KWD)': o.paid_amount || 0,
        'المتبقي (KWD)': o.amount - (o.paid_amount || 0),
        'الحالة': statuses[getObligationStatus(o)],
        'تاريخ الاستحقاق': o.due_date || '-',
      }));

      const totalObligations = data.obligations.reduce((sum, o) => sum + o.amount, 0);
      const totalPaid = data.obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);

      obligationsData.push({
        '#': '' as any,
        'الوصف': 'الإجمالي',
        'الفئة': '',
        'المبلغ (KWD)': totalObligations,
        'المدفوع (KWD)': totalPaid,
        'المتبقي (KWD)': totalObligations - totalPaid,
        'الحالة': '',
        'تاريخ الاستحقاق': '',
      });

      const obligationsSheet = XLSX.utils.json_to_sheet(obligationsData);
      obligationsSheet['!cols'] = [
        { wch: 5 },
        { wch: 30 },
        { wch: 20 },
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
      ];
      XLSX.utils.book_append_sheet(workbook, obligationsSheet, 'الالتزامات');
    }

    // Assets sheet
    if (data.assets.length > 0) {
      const assetsData = data.assets.map((asset, index) => ({
        '#': index + 1,
        'الاسم': asset.name,
        'النوع': asset.type,
        'القيمة (KWD)': asset.value,
        'تاريخ الشراء': asset.purchase_date || '-',
        'ملاحظات': asset.notes || '-',
      }));

      const totalAssets = data.assets.reduce((sum, a) => sum + a.value, 0);

      assetsData.push({
        '#': '' as any,
        'الاسم': 'الإجمالي',
        'النوع': '',
        'القيمة (KWD)': totalAssets,
        'تاريخ الشراء': '',
        'ملاحظات': '',
      });

      const assetsSheet = XLSX.utils.json_to_sheet(assetsData);
      assetsSheet['!cols'] = [
        { wch: 5 },
        { wch: 30 },
        { wch: 20 },
        { wch: 15 },
        { wch: 15 },
        { wch: 25 },
      ];
      XLSX.utils.book_append_sheet(workbook, assetsSheet, 'الأصول');
    }

    XLSX.writeFile(workbook, `${title}-${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success("تم تصدير البيانات إلى Excel بنجاح");
  };

  const handleExportPDF = async () => {
    try {
      toast.info("جاري إنشاء ملف PDF...");
      
      const data = getFilteredData();
      const totalCost = data.costs.reduce((sum, cost) => sum + cost.value, 0);
      const totalObligations = data.obligations.reduce((sum, o) => sum + o.amount, 0);
      const totalPaid = data.obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
      const totalAssets = data.assets.reduce((sum, a) => sum + a.value, 0);

      const statusesAr: Record<string, string> = {
        unpaid: "غير مدفوع",
        pending: "مدفوع جزئياً",
        paid: "مدفوع",
        overdue: "متأخر",
      };

      const shortDate = (d: string) => {
        const x = new Date(d);
        return isNaN(x.getTime()) ? d : `${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}`;
      };
      const money = (v: number) => `${formatCurrency(v)}`;

      const byCategory = Array.from(
        data.costs.reduce((m, c) => {
          const e = m.get(c.category) || { total: 0, count: 0 };
          e.total += c.value; e.count += 1; m.set(c.category, e); return m;
        }, new Map<string, { total: number; count: number }>())
      ).sort((a, b) => b[1].total - a[1].total);

      const stat = (label: string, value: string) => `
        <div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div></div>`;

      const html = `

        <div class="head">
          <div>
            <h1>${projectName}</h1>
            <p>تقرير المشروع · ${shortDate(new Date().toISOString())}</p>
          </div>
          <img src="${logoImage}" alt="" style="height: 56px; width: auto;" />
        </div>

        <div class="stats">
          ${data.costs.length > 0 ? stat('إجمالي التكاليف', money(totalCost) + ' د.ك') + stat('عدد البنود', String(data.costs.length)) : ''}
          ${data.obligations.length > 0 ? stat('المتبقي من الالتزامات', money(totalObligations - totalPaid) + ' د.ك') : ''}
        </div>

        ${byCategory.length > 0 ? `
          <h2>ملخص حسب الفئة</h2>
          <table>
            <thead><tr><th>الفئة</th><th style="width: 34%"></th><th class="num">النسبة</th><th class="num">المبلغ (د.ك)</th></tr></thead>
            <tbody>
              ${byCategory.map(([name, v]) => {
                const pct = totalCost > 0 ? (v.total / totalCost) * 100 : 0;
                const barPct = byCategory[0][1].total > 0 ? (v.total / byCategory[0][1].total) * 100 : 0;
                return `<tr><td>${name} <span style="color:#A39A90">(${v.count})</span></td><td style="padding-top:11px"><div class="bar"><span style="width:${barPct.toFixed(1)}%"></span></div></td><td class="num muted">${pct.toFixed(1)}%</td><td class="num">${money(v.total)}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        ` : ''}

        ${data.costs.length > 0 ? `
          <h2>تفاصيل التكاليف</h2>
          <table>
            <thead><tr><th style="width: 28px">#</th><th>البند</th><th>الفئة</th><th>التاريخ</th><th class="num">المبلغ (د.ك)</th></tr></thead>
            <tbody>
              ${data.costs.map((cost, index) => `
                <tr><td class="muted">${index + 1}</td><td>${cost.name}</td><td class="muted">${cost.category}</td><td class="muted">${shortDate(cost.date)}</td><td class="num">${money(cost.value)}</td></tr>
              `).join('')}
              <tr class="total"><td></td><td>الإجمالي</td><td></td><td></td><td class="num">${money(totalCost)}</td></tr>
            </tbody>
          </table>
        ` : ''}

        ${data.obligations.length > 0 ? `
          <h2>الالتزامات</h2>
          <table>
            <thead><tr><th style="width: 28px">#</th><th>الوصف</th><th>الحالة</th><th class="num">المبلغ</th><th class="num">المدفوع</th><th class="num">المتبقي</th></tr></thead>
            <tbody>
              ${data.obligations.map((o, index) => `
                <tr><td class="muted">${index + 1}</td><td>${o.description}<div style="font-size:10px;color:#A39A90">${o.category}${o.due_date ? ' · ' + shortDate(o.due_date) : ''}</div></td><td class="muted">${statusesAr[getObligationStatus(o)]}</td><td class="num">${money(o.amount)}</td><td class="num">${money(o.paid_amount || 0)}</td><td class="num">${money(o.amount - (o.paid_amount || 0))}</td></tr>
              `).join('')}
              <tr class="total"><td></td><td>الإجمالي</td><td></td><td class="num">${money(totalObligations)}</td><td class="num">${money(totalPaid)}</td><td class="num">${money(totalObligations - totalPaid)}</td></tr>
            </tbody>
          </table>
        ` : ''}

        <div class="footer">مشروعي · ${shortDate(new Date().toISOString())}</div>
      `;

      await renderHtmlToPdf(html, `${title}-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success("تم تصدير البيانات إلى PDF بنجاح");
    } catch (error) {
      console.error('PDF export error:', error);
      toast.error("حدث خطأ أثناء إنشاء ملف PDF");
    }
  };

  const generateWhatsAppMessage = () => {
    const data = getFilteredData();
    const statusesAr: Record<string, string> = {
      unpaid: "غير مدفوع",
        pending: "مدفوع جزئياً",
      paid: "مدفوع",
      overdue: "متأخر",
    };
    
    let message = `🏗️ *${projectName}*\n`;
    message += `📊 *تقرير المشروع*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    
    if (data.costs.length > 0) {
      const totalCost = data.costs.reduce((sum, cost) => sum + cost.value, 0);
      message += `💰 *التكاليف*\n`;
      message += `─────────────────\n`;
      data.costs.forEach((cost, index) => {
        message += `${index + 1}. ${cost.name}\n`;
        message += `   📁 ${cost.category}\n`;
        message += `   💵 ${formatCurrency(cost.value)} د.ك\n`;
        message += `   📅 ${formatDate(cost.date)}\n\n`;
      });
      message += `*الإجمالي: ${formatCurrency(totalCost)} د.ك*\n\n`;
    }
    
    if (data.obligations.length > 0) {
      const totalObligations = data.obligations.reduce((sum, o) => sum + o.amount, 0);
      const totalPaid = data.obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
      message += `📋 *الالتزامات*\n`;
      message += `─────────────────\n`;
      data.obligations.forEach((o, index) => {
        message += `${index + 1}. ${o.description}\n`;
        message += `   📁 ${o.category}\n`;
        message += `   💵 المبلغ: ${formatCurrency(o.amount)} د.ك\n`;
        message += `   ✅ المدفوع: ${formatCurrency(o.paid_amount || 0)} د.ك\n`;
        message += `   ⏳ المتبقي: ${formatCurrency(o.amount - (o.paid_amount || 0))} د.ك\n`;
        message += `   📌 الحالة: ${statusesAr[getObligationStatus(o)]}\n`;
        if (o.due_date) message += `   📅 الاستحقاق: ${o.due_date}\n`;
        message += `\n`;
      });
      message += `*إجمالي الالتزامات: ${formatCurrency(totalObligations)} د.ك*\n`;
      message += `*المدفوع: ${formatCurrency(totalPaid)} د.ك*\n`;
      message += `*المتبقي: ${formatCurrency(totalObligations - totalPaid)} د.ك*\n\n`;
    }
    
    if (data.assets.length > 0) {
      const totalAssets = data.assets.reduce((sum, a) => sum + a.value, 0);
      message += `🏢 *الأصول*\n`;
      message += `─────────────────\n`;
      data.assets.forEach((asset, index) => {
        message += `${index + 1}. ${asset.name}\n`;
        message += `   📁 النوع: ${asset.type}\n`;
        message += `   💵 القيمة: ${formatCurrency(asset.value)} د.ك\n`;
        if (asset.purchase_date) message += `   📅 تاريخ الشراء: ${asset.purchase_date}\n`;
        if (asset.notes) message += `   📝 ملاحظات: ${asset.notes}\n`;
        message += `\n`;
      });
      message += `*إجمالي الأصول: ${formatCurrency(totalAssets)} د.ك*\n\n`;
    }
    
    message += `━━━━━━━━━━━━━━━━━━\n`;
    message += `📅 ${formatDate(new Date().toISOString())}`;
    
    return message;
  };

  const handleShareWhatsApp = () => {
    const message = generateWhatsAppMessage();
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
    toast.success("جاري فتح واتساب...");
  };

  const handleExport = () => {
    handleExportPDF();
  };

  const clearDateRange = () => {
    setStartDate(undefined);
    setEndDate(undefined);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-card border rounded-lg">
      {/* Report Type Dropdown */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">نوع التقرير</label>
        <Select value={selectedReportType} onValueChange={(value: ReportType) => setSelectedReportType(value)}>
          <SelectTrigger className="w-[140px] bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover z-50">
            <SelectItem value="all">جميع التقارير</SelectItem>
            <SelectItem value="costs">التكاليف</SelectItem>
            <SelectItem value="obligations">الالتزامات</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Item Selection Button */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">تحديد البنود</label>
        <Dialog open={isItemSelectorOpen} onOpenChange={setIsItemSelectorOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "gap-2",
                useItemSelection && "border-primary bg-primary/10"
              )}
            >
              <Filter className="h-4 w-4" />
              {useItemSelection ? `${totalSelectedItems} محدد` : "تحديد"}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>تحديد البنود للتصدير</DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="costs" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="costs" className="gap-2">
                  التكاليف
                  {selectedCostIds.size > 0 && (
                    <span className="text-xs bg-primary text-primary-foreground rounded-full px-2">
                      {selectedCostIds.size}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="obligations" className="gap-2">
                  الالتزامات
                  {selectedObligationIds.size > 0 && (
                    <span className="text-xs bg-primary text-primary-foreground rounded-full px-2">
                      {selectedObligationIds.size}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Costs Tab */}
              <TabsContent value="costs" className="space-y-4">
                <div className="flex items-center gap-2 p-2 border-b">
                  <Checkbox
                    id="select-all-costs"
                    checked={costs.length > 0 && selectedCostIds.size === costs.length}
                    onCheckedChange={(checked) => toggleAllCosts(!!checked)}
                  />
                  <label htmlFor="select-all-costs" className="text-sm font-medium cursor-pointer">
                    تحديد الكل ({costs.length})
                  </label>
                </div>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-4 p-2">
                    {/* Categories Section */}
                    {costCategories.size > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">الفئات</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from(costCategories.entries()).map(([category, items]) => (
                            <div key={category} className="flex items-center gap-2 p-2 rounded border hover:bg-muted/50">
                              <Checkbox
                                id={`cost-category-${category}`}
                                checked={isCostCategorySelected(category)}
                                onCheckedChange={(checked) => toggleCostCategory(category, !!checked)}
                              />
                              <label htmlFor={`cost-category-${category}`} className="flex-1 cursor-pointer text-sm">
                                <span className="font-medium">{category}</span>
                                <span className="text-muted-foreground mr-2">({items.length})</span>
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Individual Items Section */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">البنود</h4>
                      {costs.map((cost) => (
                        <div key={cost.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
                          <Checkbox
                            id={`cost-${cost.id}`}
                            checked={selectedCostIds.has(cost.id)}
                            onCheckedChange={(checked) => toggleCost(cost.id, !!checked)}
                          />
                          <label htmlFor={`cost-${cost.id}`} className="flex-1 cursor-pointer">
                            <div className="font-medium">{cost.name}</div>
                            <div className="text-sm text-muted-foreground flex gap-4">
                              <span>{cost.category}</span>
                              <span dir="ltr">{formatCurrency(cost.value)} KWD</span>
                            </div>
                          </label>
                        </div>
                      ))}
                      {costs.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">لا توجد تكاليف</p>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Obligations Tab */}
              <TabsContent value="obligations" className="space-y-4">
                <div className="flex items-center gap-2 p-2 border-b">
                  <Checkbox
                    id="select-all-obligations"
                    checked={obligations.length > 0 && selectedObligationIds.size === obligations.length}
                    onCheckedChange={(checked) => toggleAllObligations(!!checked)}
                  />
                  <label htmlFor="select-all-obligations" className="text-sm font-medium cursor-pointer">
                    تحديد الكل ({obligations.length})
                  </label>
                </div>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-4 p-2">
                    {/* Categories Section */}
                    {obligationCategories.size > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">الفئات</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from(obligationCategories.entries()).map(([category, items]) => (
                            <div key={category} className="flex items-center gap-2 p-2 rounded border hover:bg-muted/50">
                              <Checkbox
                                id={`obligation-category-${category}`}
                                checked={isObligationCategorySelected(category)}
                                onCheckedChange={(checked) => toggleObligationCategory(category, !!checked)}
                              />
                              <label htmlFor={`obligation-category-${category}`} className="flex-1 cursor-pointer text-sm">
                                <span className="font-medium">{category}</span>
                                <span className="text-muted-foreground mr-2">({items.length})</span>
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Individual Items Section */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">البنود</h4>
                      {obligations.map((obligation) => (
                        <div key={obligation.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
                          <Checkbox
                            id={`obligation-${obligation.id}`}
                            checked={selectedObligationIds.has(obligation.id)}
                            onCheckedChange={(checked) => toggleObligation(obligation.id, !!checked)}
                          />
                          <label htmlFor={`obligation-${obligation.id}`} className="flex-1 cursor-pointer">
                            <div className="font-medium">{obligation.description}</div>
                            <div className="text-sm text-muted-foreground flex gap-4">
                              <span>{obligation.category}</span>
                              <span dir="ltr">{formatCurrency(obligation.amount)} KWD</span>
                            </div>
                          </label>
                        </div>
                      ))}
                      {obligations.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">لا توجد التزامات</p>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Assets Tab */}
              <TabsContent value="assets" className="space-y-4">
                <div className="flex items-center gap-2 p-2 border-b">
                  <Checkbox
                    id="select-all-assets"
                    checked={assets.length > 0 && selectedAssetIds.size === assets.length}
                    onCheckedChange={(checked) => toggleAllAssets(!!checked)}
                  />
                  <label htmlFor="select-all-assets" className="text-sm font-medium cursor-pointer">
                    تحديد الكل ({assets.length})
                  </label>
                </div>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-4 p-2">
                    {/* Types Section */}
                    {assetTypes.size > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">الأنواع</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from(assetTypes.entries()).map(([type, items]) => (
                            <div key={type} className="flex items-center gap-2 p-2 rounded border hover:bg-muted/50">
                              <Checkbox
                                id={`asset-type-${type}`}
                                checked={isAssetTypeSelected(type)}
                                onCheckedChange={(checked) => toggleAssetType(type, !!checked)}
                              />
                              <label htmlFor={`asset-type-${type}`} className="flex-1 cursor-pointer text-sm">
                                <span className="font-medium">{type}</span>
                                <span className="text-muted-foreground mr-2">({items.length})</span>
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Individual Items Section */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-muted-foreground border-b pb-2">البنود</h4>
                      {assets.map((asset) => (
                        <div key={asset.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
                          <Checkbox
                            id={`asset-${asset.id}`}
                            checked={selectedAssetIds.has(asset.id)}
                            onCheckedChange={(checked) => toggleAsset(asset.id, !!checked)}
                          />
                          <label htmlFor={`asset-${asset.id}`} className="flex-1 cursor-pointer">
                            <div className="font-medium">{asset.name}</div>
                            <div className="text-sm text-muted-foreground flex gap-4">
                              <span>{asset.type}</span>
                              <span dir="ltr">{formatCurrency(asset.value)} KWD</span>
                            </div>
                          </label>
                        </div>
                      ))}
                      {assets.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">لا توجد أصول</p>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>

            <div className="flex justify-between items-center pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                إجمالي المحدد: {totalSelectedItems} عنصر
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={clearItemSelection}>
                  إلغاء التحديد
                </Button>
                <Button onClick={applyItemSelection}>
                  <Check className="h-4 w-4 ml-2" />
                  تطبيق
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Clear Item Selection indicator */}
      {useItemSelection && (
        <Button variant="ghost" size="sm" onClick={clearItemSelection} className="mt-5 text-muted-foreground">
          إلغاء التحديد
        </Button>
      )}

      {/* Start Date Picker */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">من تاريخ</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-[130px] justify-start text-right font-normal",
                !startDate && "text-muted-foreground"
              )}
            >
              <Calendar className="ml-2 h-4 w-4" />
              {startDate ? format(startDate, "yyyy/MM/dd") : "اختر"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 bg-popover z-50" align="start">
            <CalendarComponent
              mode="single"
              selected={startDate}
              onSelect={setStartDate}
              initialFocus
              className="pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* End Date Picker */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">إلى تاريخ</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-[130px] justify-start text-right font-normal",
                !endDate && "text-muted-foreground"
              )}
            >
              <Calendar className="ml-2 h-4 w-4" />
              {endDate ? format(endDate, "yyyy/MM/dd") : "اختر"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 bg-popover z-50" align="start">
            <CalendarComponent
              mode="single"
              selected={endDate}
              onSelect={setEndDate}
              initialFocus
              className="pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Clear Date Range */}
      {(startDate || endDate) && (
        <Button variant="ghost" size="sm" onClick={clearDateRange} className="mt-5 text-muted-foreground">
          مسح التاريخ
        </Button>
      )}

      {/* Export Button */}
      <Button onClick={handleExport} className="mt-5 gap-2">
        <Download className="h-4 w-4" />
        تصدير PDF
      </Button>
    </div>
  );
};


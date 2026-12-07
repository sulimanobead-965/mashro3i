import { useMemo, useState } from "react";
import { ExportButtons } from "./ExportButtons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { StatCard, Bar, SplitBar, SectionTitle, formatKwd } from "./ui-cards";
import { getObligationStatus, obligationStatusLabelsAr, type ObligationStatus } from "@/lib/obligationStatus";

interface Cost { id: string; name: string; value: number; date: string; category: string; }
interface Obligation { id: string; category: string; description: string; amount: number; paid_amount: number; due_date: string | null; status: string; }
interface Asset { id: string; name: string; type: string; value: number; purchase_date: string | null; notes: string | null; }

interface ReportsSectionProps {
  costs: Cost[];
  obligations: Obligation[];
  assets?: Asset[];
  projectName?: string;
}

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const STATUS_STYLE: Record<ObligationStatus, { dot: string; bar: string }> = {
  paid: { dot: "bg-emerald-500", bar: "#10B981" },
  pending: { dot: "bg-amber-500", bar: "#F59E0B" },
  unpaid: { dot: "bg-stone-400", bar: "#A8A29E" },
  overdue: { dot: "bg-red-500", bar: "#EF4444" },
};

export const ReportsSection = ({ costs, obligations, projectName = "مشروعي" }: ReportsSectionProps) => {
  const { t, dir } = useLanguage();
  const [showExport, setShowExport] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const totalCost = costs.reduce((s, c) => s + c.value, 0);

  const categories = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    costs.forEach((c) => {
      const e = map.get(c.category) || { total: 0, count: 0 };
      e.total += c.value; e.count += 1; map.set(c.category, e);
    });
    return Array.from(map.entries()).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total);
  }, [costs]);

  const months = useMemo(() => {
    const map = new Map<string, number>();
    costs.forEach((c) => {
      const d = new Date(c.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, (map.get(key) || 0) + c.value);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([key, total]) => {
      const [y, m] = key.split("-");
      return { key, label: `${MONTHS_AR[Number(m) - 1]} ${y}`, total };
    });
  }, [costs]);
  const maxMonth = Math.max(0, ...months.map((m) => m.total));
  const avgMonth = months.length ? totalCost / months.length : 0;

  const totalObligations = obligations.reduce((s, o) => s + o.amount, 0);
  const totalPaid = obligations.reduce((s, o) => s + (o.paid_amount || 0), 0);
  const totalRemaining = totalObligations - totalPaid;
  const paidPct = totalObligations > 0 ? (totalPaid / totalObligations) * 100 : 0;

  const byStatus = useMemo(() => {
    const map: Record<ObligationStatus, { count: number; amount: number }> = {
      unpaid: { count: 0, amount: 0 }, pending: { count: 0, amount: 0 }, paid: { count: 0, amount: 0 }, overdue: { count: 0, amount: 0 },
    };
    obligations.forEach((o) => { const s = getObligationStatus(o); map[s].count += 1; map[s].amount += o.amount; });
    return map;
  }, [obligations]);

  const obligationCategories = useMemo(() => {
    const map = new Map<string, { total: number; paid: number }>();
    obligations.forEach((o) => {
      const e = map.get(o.category) || { total: 0, paid: 0 };
      e.total += o.amount; e.paid += o.paid_amount || 0; map.set(o.category, e);
    });
    return Array.from(map.entries()).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total);
  }, [obligations]);

  const visibleCategories = showAllCategories ? categories : categories.slice(0, 8);

  return (
    <div className="space-y-4" dir={dir}>
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setShowExport(!showExport)} className="gap-2 rounded-full">
          <Download className="h-4 w-4" />
          {t('reports.export')}
          {showExport ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      {showExport && (
        <ExportButtons costs={costs} obligations={obligations} assets={[]} title="تقرير-المشروع" projectName={projectName} />
      )}

      <Tabs defaultValue="costs" className="w-full">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-4 h-11 rounded-full">
          <TabsTrigger value="costs" className="rounded-full">{t('reports.costs')}</TabsTrigger>
          <TabsTrigger value="obligations" className="rounded-full">{t('reports.obligations')}</TabsTrigger>
        </TabsList>

        <TabsContent value="costs" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard className="col-span-2" label={t('reports.totalCosts')} value={formatKwd(totalCost)} tone="primary" />
            <StatCard label={t('reports.itemsCount')} value={costs.length} />
            <StatCard label={t('reports.categoriesCount')} value={categories.length} />
          </div>

          <section className="space-y-3">
            <SectionTitle>{t('reports.costsByCategory')}</SectionTitle>
            {categories.length === 0 ? (
              <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">{t('common.noData')}</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {visibleCategories.map((c, i) => {
                  const pct = totalCost > 0 ? (c.total / totalCost) * 100 : 0;
                  return (
                    <div key={c.name} className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-3.5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold text-foreground">{c.name}</p>
                        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground" dir="ltr">{pct.toFixed(0)}%</span>
                      </div>
                      <p className="whitespace-nowrap text-lg font-bold text-foreground" dir="ltr" style={{ textAlign: "right" }}>{formatKwd(c.total, 0)}</p>
                      <Bar value={c.total} max={categories[0].total} color={i === 0 ? "#E8A20E" : "#F2C25C"} />
                      <p className="text-[11px] text-muted-foreground">{t('reports.itemsCount')}: {c.count}</p>
                    </div>
                  );
                })}
              </div>
            )}
            {categories.length > 8 && (
              <div className="flex justify-center">
                <Button variant="ghost" size="sm" onClick={() => setShowAllCategories(!showAllCategories)} className="gap-1">
                  {showAllCategories ? t('reports.showLess') : t('reports.showAll').replace('{count}', String(categories.length))}
                  {showAllCategories ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </div>
            )}
          </section>

          {months.length > 0 && (
            <section className="space-y-3">
              <SectionTitle action={<span className="text-sm text-muted-foreground">{t('reports.monthlyAverage')}: <span dir="ltr">{formatKwd(avgMonth, 0)}</span></span>}>
                {t('reports.monthly')}
              </SectionTitle>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {months.map((m) => (
                  <div key={m.key} className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{m.label}</span>
                      <span className="font-bold" dir="ltr">{formatKwd(m.total, 0)}</span>
                    </div>
                    <Bar value={m.total} max={maxMonth} color="#C98A2E" />
                  </div>
                ))}
              </div>
            </section>
          )}
        </TabsContent>

        <TabsContent value="obligations" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard className="col-span-2" label={t('reports.totalObligations')} value={formatKwd(totalObligations)} tone="primary" hint={`${t('reports.obligationsCount')}: ${obligations.length}`} />
            <StatCard label={t('reports.paidAmount')} value={formatKwd(totalPaid, 0)} tone="success" />
            <StatCard label={t('reports.remainingAmount')} value={formatKwd(totalRemaining, 0)} tone="warning" />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{t('reports.paymentProgress')}</span>
              <span className="font-bold text-emerald-700" dir="ltr">{paidPct.toFixed(0)}%</span>
            </div>
            <SplitBar paid={totalPaid} total={totalObligations} />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />{t('obligations.paid')}</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-300" />{t('obligations.remaining')}</span>
            </div>
          </div>

          <section className="space-y-3">
            <SectionTitle>{t('reports.byStatus')}</SectionTitle>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(Object.keys(byStatus) as ObligationStatus[]).map((s) => (
                <div key={s} className="flex min-h-[96px] flex-col justify-between gap-2 rounded-2xl border bg-card p-4 shadow-sm">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground"><span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLE[s].dot}`} />{obligationStatusLabelsAr[s]}</span>
                  <span className="text-2xl font-bold">{byStatus[s].count}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{formatKwd(byStatus[s].amount, 0)}</span>
                </div>
              ))}
            </div>
          </section>

          {obligationCategories.length > 0 && (
            <section className="space-y-3">
              <SectionTitle>{t('reports.obligationsByCategory')}</SectionTitle>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {obligationCategories.map((c) => (
                  <div key={c.name} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate font-semibold">{c.name}</p>
                      <span className="shrink-0 font-bold" dir="ltr">{formatKwd(c.total, 0)}</span>
                    </div>
                    <SplitBar paid={c.paid} total={c.total} />
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex flex-col gap-0.5 rounded-xl bg-emerald-50 px-3 py-2">
                        <span className="text-emerald-800">{t('obligations.paidAmount')}</span>
                        <span className="whitespace-nowrap text-sm font-bold text-emerald-700" dir="ltr" style={{ textAlign: "right" }}>{formatKwd(c.paid, 0)}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 rounded-xl bg-orange-50 px-3 py-2">
                        <span className="text-orange-800">{t('obligations.remainingAmount')}</span>
                        <span className="whitespace-nowrap text-sm font-bold text-orange-700" dir="ltr" style={{ textAlign: "right" }}>{formatKwd(c.total - c.paid, 0)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

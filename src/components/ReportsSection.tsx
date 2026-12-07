import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartsSection } from "./ChartsSection";
import { ObligationsChartsSection } from "./ObligationsChartsSection";
import { ExportButtons } from "./ExportButtons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pie3D } from "./Pie3D";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#ec4899", "#06b6d4", "#84cc16", "#f97316", "#6366f1",
  "#14b8a6", "#a855f7", "#22c55e", "#eab308"
];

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

interface ReportsSectionProps {
  costs: Cost[];
  obligations: Obligation[];
  assets?: Asset[];
  projectName?: string;
}

export const ReportsSection = ({ costs, obligations, assets = [], projectName = "مشروعي" }: ReportsSectionProps) => {
  const { t, dir } = useLanguage();
  const totalCost = costs.reduce((sum, cost) => sum + cost.value, 0);

  const costsByCategory = costs.reduce((acc, cost) => {
    if (!acc[cost.category]) {
      acc[cost.category] = 0;
    }
    acc[cost.category] += cost.value;
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(costsByCategory)
    .sort((a, b) => b[1] - a[1]);

  const totalObligations = obligations.reduce((sum, o) => sum + o.amount, 0);
  const totalPaid = obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
  const totalRemaining = totalObligations - totalPaid;

  // Assets calculations
  const totalAssets = assets.reduce((sum, a) => sum + a.value, 0);

  const assetsByType = useMemo(() => {
    const grouped = assets.reduce((acc, asset) => {
      if (!acc[asset.type]) {
        acc[asset.type] = 0;
      }
      acc[asset.type] += asset.value;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(grouped).map(([name, value], index) => ({
      name,
      value,
      color: COLORS[index % COLORS.length],
      percentage: totalAssets > 0 ? ((value / totalAssets) * 100).toFixed(1) : "0"
    }));
  }, [assets, totalAssets]);

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getPercentage = (value: number) => {
    return ((value / totalCost) * 100).toFixed(1);
  };

  const [showExport, setShowExport] = useState(false);

  return (
    <div className="space-y-3" dir={dir}>
      <div className="flex justify-end items-center">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowExport(!showExport)}
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          {t('reports.export')}
          {showExport ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      {showExport && (
        <div className="animate-in slide-in-from-top-2 duration-200">
          <ExportButtons costs={costs} obligations={obligations} assets={assets} title="تقرير-المشروع" projectName={projectName} />
        </div>
      )}

      <Tabs defaultValue="costs" className="w-full">
        <TabsList className="grid w-full max-w-lg mx-auto grid-cols-3 mb-3">
          <TabsTrigger value="costs">{t('reports.costs')}</TabsTrigger>
          <TabsTrigger value="obligations">{t('reports.obligations')}</TabsTrigger>
          <TabsTrigger value="assets">{t('reports.assets')}</TabsTrigger>
        </TabsList>

        <TabsContent value="costs" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.costsSummary')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center pb-3 border-b">
                  <span className="text-sm text-muted-foreground">{t('reports.totalCosts')}</span>
                  <span className="text-lg font-bold text-primary" dir="ltr">{formatCurrency(totalCost)} KWD</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('reports.itemsCount')}</span>
                  <span className="text-base font-semibold" dir="ltr">{costs.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('reports.categoriesCount')}</span>
                  <span className="text-base font-semibold" dir="ltr">{sortedCategories.length}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.costsByCategory')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sortedCategories.map(([category, value]) => (
                  <div key={category} className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-medium">{category}</span>
                      <span className="text-muted-foreground" dir="ltr">{formatCurrency(value)} KWD ({getPercentage(value)}%)</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${getPercentage(value)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <ChartsSection costs={costs} />
        </TabsContent>

        <TabsContent value="obligations" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.totalObligations')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-primary" dir="ltr">{formatCurrency(totalObligations)} KWD</p>
                <p className="text-sm text-muted-foreground mt-2">{t('reports.obligationsCount')}: {obligations.length}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.paidAmount')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600" dir="ltr">{formatCurrency(totalPaid)} KWD</p>
                <p className="text-sm text-muted-foreground mt-2">
                  {totalObligations > 0 ? ((totalPaid / totalObligations) * 100).toFixed(1) : 0}% {t('reports.ofTotal')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.remainingAmount')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-orange-600" dir="ltr">{formatCurrency(totalRemaining)} KWD</p>
                <p className="text-sm text-muted-foreground mt-2">
                  {totalObligations > 0 ? ((totalRemaining / totalObligations) * 100).toFixed(1) : 0}% {t('reports.ofTotal')}
                </p>
              </CardContent>
            </Card>
          </div>

          <ObligationsChartsSection obligations={obligations} />
        </TabsContent>

        <TabsContent value="assets" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.totalAssets')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-primary" dir="ltr">{formatCurrency(totalAssets)} KWD</p>
                <p className="text-sm text-muted-foreground mt-2">{t('reports.assetsCount')}: {assets.length}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.typesCount')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-blue-600" dir="ltr">{assetsByType.length}</p>
                <p className="text-sm text-muted-foreground mt-2">{t('reports.differentTypes')}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('reports.averageValue')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-purple-600" dir="ltr">{formatCurrency(assets.length > 0 ? totalAssets / assets.length : 0)} KWD</p>
                <p className="text-sm text-muted-foreground mt-2">{t('reports.perAsset')}</p>
              </CardContent>
            </Card>
          </div>

          {/* Pie Chart */}
          {assetsByType.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">{t('reports.assetsByType')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <Pie3D
                      data={assetsByType.map(a => ({ name: a.name, value: a.value, color: a.color }))}
                      height={340}
                      depth={30}
                      innerRadiusRatio={0.45}
                      formatValue={formatCurrency}
                      unit="KWD"
                    />
                  </div>

                  <div className="space-y-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('reports.type')}</TableHead>
                          <TableHead>{t('reports.valueLabel')}</TableHead>
                          <TableHead>{t('reports.percentage')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {assetsByType.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              {item.name}
                            </TableCell>
                            <TableCell dir="ltr">{formatCurrency(item.value)} KWD</TableCell>
                            <TableCell>{item.percentage}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

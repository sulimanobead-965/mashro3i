import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Plus, Trash2, Edit2, Check, X, Building2, PieChart, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useLanguage } from "@/contexts/LanguageContext";

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#ec4899", "#06b6d4", "#84cc16", "#f97316", "#6366f1",
  "#14b8a6", "#a855f7", "#22c55e", "#eab308"
];

interface Asset {
  id: string;
  name: string;
  type: string;
  value: number;
  purchase_date: string | null;
  notes: string | null;
}

interface AssetsSectionProps {
  assets: Asset[];
  onUpdate: () => void;
}

const assetTypes = [
  "حساب جاري",
  "حساب توفير",
  "وديعة استثمارية",
  "أسهم",
  "محافظ",
  "بطاقات الائتمان",
  "قرض حسن",
  "تمويل بنكي",
  "معدات",
  "مركبات",
  "عقارات",
  "أثاث",
  "أجهزة",
  "أخرى"
];

export function AssetsSection({ assets, onUpdate }: AssetsSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    value: "",
    purchase_date: "",
    notes: "",
  });

  // Delete confirmation
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteAssetId, setDeleteAssetId] = useState<string | null>(null);

  // Adjust value dialog
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustAssetId, setAdjustAssetId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustType, setAdjustType] = useState<"add" | "subtract">("add");

  const { t, dir } = useLanguage();

  const resetForm = () => {
    setFormData({ name: "", type: "", value: "", purchase_date: "", notes: "" });
    setIsAdding(false);
    setEditingId(null);
  };

  const handleAdd = async () => {
    if (!formData.name || !formData.type || !formData.value) {
      toast.error(t('error.fillAllFields'));
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("assets").insert({
      user_id: user.id,
      name: formData.name,
      type: formData.type,
      value: parseFloat(formData.value),
      purchase_date: formData.purchase_date || null,
      notes: formData.notes || null,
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
    const { error } = await supabase.from("assets").update({
      name: formData.name,
      type: formData.type,
      value: parseFloat(formData.value),
      purchase_date: formData.purchase_date || null,
      notes: formData.notes || null,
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
    setDeleteAssetId(id);
    setShowDeleteDialog(true);
  };

  const handleDelete = async () => {
    if (!deleteAssetId) return;

    const { error } = await supabase.from("assets").delete().eq("id", deleteAssetId);
    if (error) {
      toast.error(t('error.deleteFailed'));
      return;
    }
    toast.success(t('success.deleted'));
    setShowDeleteDialog(false);
    setDeleteAssetId(null);
    onUpdate();
  };

  const startEdit = (asset: Asset) => {
    setEditingId(asset.id);
    setFormData({
      name: asset.name,
      type: asset.type,
      value: asset.value.toString(),
      purchase_date: asset.purchase_date || "",
      notes: asset.notes || "",
    });
  };

  const openAdjustDialog = (assetId: string, type: "add" | "subtract") => {
    setAdjustAssetId(assetId);
    setAdjustType(type);
    setAdjustAmount("");
    setShowAdjustDialog(true);
  };

  const handleAdjustValue = async () => {
    if (!adjustAssetId || !adjustAmount) {
      toast.error('أدخل مبلغاً صحيحاً');
      return;
    }
    const amt = parseFloat(adjustAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error('أدخل مبلغاً صحيحاً');
      return;
    }
    const asset = assets.find(a => a.id === adjustAssetId);
    if (!asset) return;

    const newValue = adjustType === "add" ? asset.value + amt : asset.value - amt;

    const { error } = await supabase
      .from("assets")
      .update({ value: newValue })
      .eq("id", adjustAssetId);

    if (error) {
      toast.error(t('error.updateFailed'));
      return;
    }

    toast.success(t('success.updated'));
    setShowAdjustDialog(false);
    setAdjustAssetId(null);
    setAdjustAmount("");
    onUpdate();
  };

  const totalValue = assets.reduce((sum, a) => sum + a.value, 0);

  // Group assets by type for pie chart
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
      percentage: totalValue > 0 ? ((value / totalValue) * 100).toFixed(1) : "0"
    }));
  }, [assets, totalValue]);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{t('assets.title')}</CardTitle>
        <Button onClick={() => setIsAdding(true)} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {t('assets.add')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="bg-blue-50 dark:bg-blue-950/30">
            <CardContent className="pt-4 flex items-center gap-3">
              <Building2 className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('assets.totalValue')}</p>
                <p className="text-2xl font-bold text-blue-600">{totalValue.toLocaleString("en-US")} KWD</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 dark:bg-purple-950/30">
            <CardContent className="pt-4 flex items-center gap-3">
              <PieChart className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">{t('assets.typesCount')}</p>
                <p className="text-2xl font-bold text-purple-600">{assetsByType.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pie Chart Section */}
        {assetsByType.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                {t('assets.distribution')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart */}
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={assetsByType}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        nameKey="name"
                        label={({ percentage }) => `${percentage}%`}
                        labelLine={false}
                      >
                        {assetsByType.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [`${value.toLocaleString("en-US")} KWD`, t('assets.value')]}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          direction: dir
                        }}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend Table */}
                <div className="space-y-2">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('assets.type')}</TableHead>
                        <TableHead>{t('assets.value')}</TableHead>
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
                          <TableCell>{item.value.toLocaleString("en-US")} KWD</TableCell>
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

        {isAdding && (
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 p-4 border rounded-lg bg-muted/30">
            <div>
              <Label>{t('assets.name')}</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div>
              <Label>{t('assets.type')}</Label>
              <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                <SelectTrigger><SelectValue placeholder={t('assets.selectType')} /></SelectTrigger>
                <SelectContent>
                  {assetTypes.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t('assets.value')}</Label>
              <Input type="number" value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })} />
            </div>
            <div>
              <Label>{t('assets.purchaseDate')}</Label>
              <Input type="date" value={formData.purchase_date} onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })} />
            </div>
            <div>
              <Label>{t('assets.notes')}</Label>
              <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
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
              <TableHead>{t('assets.name')}</TableHead>
              <TableHead>{t('assets.type')}</TableHead>
              <TableHead>{t('assets.value')}</TableHead>
              <TableHead>{t('assets.purchaseDate')}</TableHead>
              <TableHead>{t('assets.notes')}</TableHead>
              <TableHead>{t('assets.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assets.map((asset) => (
              <TableRow key={asset.id}>
                {editingId === asset.id ? (
                  <>
                    <TableCell><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} /></TableCell>
                    <TableCell>
                      <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {assetTypes.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell><Input type="number" value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })} /></TableCell>
                    <TableCell><Input type="date" value={formData.purchase_date} onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })} /></TableCell>
                    <TableCell><Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} /></TableCell>
                    <TableCell className="flex gap-2">
                      <Button size="sm" onClick={() => handleUpdate(asset.id)}><Check className="h-4 w-4" /></Button>
                      <Button size="sm" variant="outline" onClick={resetForm}><X className="h-4 w-4" /></Button>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>{asset.name}</TableCell>
                    <TableCell>{asset.type}</TableCell>
                    <TableCell>{asset.value.toLocaleString("en-US")} KWD</TableCell>
                    <TableCell>{asset.purchase_date || "-"}</TableCell>
                    <TableCell>{asset.notes || "-"}</TableCell>
                    <TableCell className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openAdjustDialog(asset.id, "add")} title="إضافة للقيمة">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openAdjustDialog(asset.id, "subtract")} title="خصم من القيمة">
                        <TrendingDown className="h-4 w-4 text-orange-600" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => startEdit(asset)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => confirmDelete(asset.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('assets.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('assets.confirmDeleteDescription')}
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

      {/* Adjust Value Dialog */}
      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {adjustType === "add" ? "إضافة للقيمة" : "خصم من القيمة"}
            </DialogTitle>
            <DialogDescription asChild>
              <div>
                {(() => {
                  const a = assets.find(x => x.id === adjustAssetId);
                  if (!a) return null;
                  const amt = parseFloat(adjustAmount) || 0;
                  const newVal = adjustType === "add" ? a.value + amt : a.value - amt;
                  return (
                    <span>
                      القيمة الحالية: <span dir="ltr">{a.value.toLocaleString("en-US")} KWD</span>
                      {amt > 0 && (
                        <> — القيمة الجديدة: <span dir="ltr">{newVal.toLocaleString("en-US")} KWD</span></>
                      )}
                    </span>
                  );
                })()}
              </div>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>المبلغ</Label>
            <Input
              type="number"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              placeholder="0.00"
              dir="ltr"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAdjustDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleAdjustValue} disabled={!adjustAmount}>
              {adjustType === "add" ? "إضافة" : "خصم"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Pie3D } from "./Pie3D";
import { getObligationStatus } from "@/lib/obligationStatus";

interface Obligation {
  id: string;
  category: string;
  description: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
}

interface ObligationsChartsSectionProps {
  obligations: Obligation[];
}

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#3B82F6', '#EC4899', '#14B8A6', '#F97316'];

const statuses = [
  { value: "unpaid", label: "غير مدفوع", color: "#9CA3AF" },
  { value: "pending", label: "مدفوع جزئياً", color: "#F59E0B" },
  { value: "paid", label: "مدفوع", color: "#10B981" },
  { value: "overdue", label: "متأخر", color: "#EF4444" },
];

export const ObligationsChartsSection = ({ obligations }: ObligationsChartsSectionProps) => {
  // Group by category
  const byCategory = obligations.reduce((acc, o) => {
    if (!acc[o.category]) {
      acc[o.category] = { total: 0, paid: 0 };
    }
    acc[o.category].total += o.amount;
    acc[o.category].paid += o.paid_amount || 0;
    return acc;
  }, {} as Record<string, { total: number; paid: number }>);

  const categoryData = Object.entries(byCategory)
    .sort((a, b) => b[1].total - a[1].total)
    .map(([category, { total, paid }]) => ({
      category,
      total,
      paid,
      remaining: total - paid,
    }));

  // Group by status
  const byStatus = obligations.reduce((acc, o) => {
    const status = getObligationStatus(o);
    if (!acc[status]) {
      acc[status] = 0;
    }
    acc[status] += o.amount;
    return acc;
  }, {} as Record<string, number>);

  const statusData = statuses.map(s => ({
    name: s.label,
    value: byStatus[s.value] || 0,
    color: s.color,
  })).filter(s => s.value > 0);

  // Payment progress
  const totalAmount = obligations.reduce((sum, o) => sum + o.amount, 0);
  const totalPaid = obligations.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
  const paymentData = [
    { name: "المدفوع", value: totalPaid, color: "#10B981" },
    { name: "المتبقي", value: totalAmount - totalPaid, color: "#F59E0B" },
  ];

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card dir="rtl">
          <CardHeader>
            <CardTitle>حالة السداد - ثلاثي الأبعاد</CardTitle>
          </CardHeader>
          <CardContent>
            <Pie3D
              data={paymentData.map(p => ({ name: p.name, value: p.value, color: p.color }))}
              height={320}
              depth={28}
              formatValue={formatCurrency}
              unit="KWD"
            />
          </CardContent>
        </Card>

        <Card dir="rtl">
          <CardHeader>
            <CardTitle>الالتزامات حسب الحالة - ثلاثي الأبعاد</CardTitle>
          </CardHeader>
          <CardContent>
            <Pie3D
              data={statusData.map(s => ({ name: s.name, value: s.value, color: s.color }))}
              height={320}
              depth={28}
              formatValue={formatCurrency}
              unit="KWD"
            />
          </CardContent>
        </Card>
      </div>

      {categoryData.length > 0 && (
        <Card dir="rtl">
          <CardHeader>
            <CardTitle>الالتزامات حسب الفئة</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip formatter={(value: number) => `${formatCurrency(value)} KWD`} />
                <Legend />
                <Bar dataKey="paid" fill="#10B981" name="المدفوع" stackId="a" />
                <Bar dataKey="remaining" fill="#F59E0B" name="المتبقي" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

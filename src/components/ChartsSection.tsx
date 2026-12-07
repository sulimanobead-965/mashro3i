import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Pie3D } from "./Pie3D";

interface Cost {
  id: string;
  name: string;
  value: number;
  date: string;
  category: string;
}

interface ChartsSectionProps {
  costs: Cost[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B9D'];

export const ChartsSection = ({ costs }: ChartsSectionProps) => {
  const costsByCategory = costs.reduce((acc, cost) => {
    if (!acc[cost.category]) {
      acc[cost.category] = 0;
    }
    acc[cost.category] += cost.value;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(costsByCategory).map(([name, value], i) => ({
    name,
    value,
    color: COLORS[i % COLORS.length],
  }));

  const barData = Object.entries(costsByCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([category, value]) => ({
      category,
      value,
    }));

  // Group costs by month
  const costsByMonth = costs.reduce((acc, cost) => {
    const date = new Date(cost.date);
    const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!acc[monthYear]) {
      acc[monthYear] = 0;
    }
    acc[monthYear] += cost.value;
    return acc;
  }, {} as Record<string, number>);

  const monthlyData = Object.entries(costsByMonth)
    .sort()
    .map(([month, value]) => ({
      month,
      value,
    }));

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card dir="rtl">
          <CardHeader>
            <CardTitle>التكاليف حسب الفئة - رسم دائري ثلاثي الأبعاد</CardTitle>
          </CardHeader>
          <CardContent>
            <Pie3D data={pieData} height={340} depth={30} formatValue={formatCurrency} unit="KWD" />
          </CardContent>
        </Card>

        <Card dir="rtl">
          <CardHeader>
            <CardTitle>التكاليف حسب الفئة - رسم بياني</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip formatter={(value: number) => `${formatCurrency(value)} KWD`} />
                <Legend />
                <Bar dataKey="value" fill="#8884d8" name="القيمة (KWD)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {monthlyData.length > 0 && (
        <Card dir="rtl">
          <CardHeader>
            <CardTitle>التكاليف الشهرية</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: number) => `${formatCurrency(value)} KWD`} />
                <Legend />
                <Bar dataKey="value" fill="#82ca9d" name="القيمة (KWD)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

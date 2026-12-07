import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const categories = [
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
  "أخرى"
];

interface CostFormProps {
  onSuccess: () => void;
}

export const CostForm = ({ onSuccess }: CostFormProps) => {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t, dir } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !value || !date || !category) {
      toast.error(t('error.fillAllFields'));
      return;
    }

    setIsSubmitting(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast.error(t('error.loginRequired'));
      setIsSubmitting(false);
      return;
    }

    const { error } = await supabase
      .from("construction_costs")
      .insert({
        name,
        value: parseFloat(value),
        date,
        category,
        user_id: user.id
      });

    setIsSubmitting(false);

    if (error) {
      toast.error(t('error.addFailed'));
      console.error(error);
      return;
    }

    toast.success(t('success.costAdded'));
    setName("");
    setValue("");
    setDate("");
    setCategory("");
    onSuccess();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t('costForm.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('costForm.itemName')}</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('costForm.itemName.placeholder')}
                required
                dir={dir}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">{t('costForm.value')}</Label>
              <Input
                id="value"
                type="number"
                step="0.01"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="0.00"
                required
                dir={dir}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">{t('costForm.date')}</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">{t('costForm.category')}</Label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
                dir={dir}
              >
                <option value="">{t('costForm.selectCategory')}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? t('costForm.submitting') : t('costForm.submit')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

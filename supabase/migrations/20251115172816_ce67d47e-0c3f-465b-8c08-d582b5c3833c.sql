-- إنشاء جدول التكاليف
CREATE TABLE public.construction_costs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  value DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- تفعيل RLS
ALTER TABLE public.construction_costs ENABLE ROW LEVEL SECURITY;

-- السماح بالقراءة للجميع
CREATE POLICY "يمكن للجميع مشاهدة التكاليف" 
ON public.construction_costs 
FOR SELECT 
USING (true);

-- السماح بالإضافة للجميع
CREATE POLICY "يمكن للجميع إضافة تكاليف" 
ON public.construction_costs 
FOR INSERT 
WITH CHECK (true);

-- السماح بالتعديل للجميع
CREATE POLICY "يمكن للجميع تعديل التكاليف" 
ON public.construction_costs 
FOR UPDATE 
USING (true);

-- السماح بالحذف للجميع
CREATE POLICY "يمكن للجميع حذف التكاليف" 
ON public.construction_costs 
FOR DELETE 
USING (true);

-- إدراج البيانات الأولية من Notion
INSERT INTO public.construction_costs (name, value, date, category) VALUES
('دفعة اولى تكييف', 2490, '2024-08-11', 'التكييف'),
('دفعة اسمنت', 100, '2024-08-21', 'خرسانة'),
('دفعة كهربائي', 650, '2024-09-18', 'الكهرباء'),
('رسوم دعم', 4530, '2024-08-25', 'مواد بناء'),
('تانكي الماء', 400, '2024-09-25', 'الماء'),
('تجهيز الموقع', 300, '2024-10-07', 'مواد بناء'),
('المكتب الهندسي', 1350, '2024-10-08', 'المكتب الهندسي'),
('دفعة اولى حفر', 200, '2024-10-09', 'الحفر والدفن'),
('مواد بناء', 184.5, '2024-11-10', 'مواد بناء'),
('أسمنت ورمل ونقل', 139, '2024-10-16', 'مواد بناء');

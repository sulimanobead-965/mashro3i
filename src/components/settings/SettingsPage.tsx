import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Palette, List, Save, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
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

interface Category {
  id: string;
  name: string;
  color: string;
}

interface ThemeSettings {
  primaryColor: string;
  backgroundColor: string;
  cardColor: string;
  textColor: string;
  pageTitleColor: string;
  cardTitleColor: string;
}

const defaultCategories: Category[] = [
  { id: "1", name: "مواد البناء", color: "#6B7FE3" },
  { id: "2", name: "أجور العمال", color: "#8B9BEB" },
  { id: "3", name: "معدات", color: "#4A5FD4" },
  { id: "4", name: "نقل", color: "#A5B4F5" },
  { id: "5", name: "أخرى", color: "#3A4FC4" },
];

const defaultTheme: ThemeSettings = {
  primaryColor: "#6B7FE3",
  backgroundColor: "#F0F4FF",
  cardColor: "#FFFFFF",
  textColor: "#4A5FD4",
  pageTitleColor: "#3A4FC4",
  cardTitleColor: "#4A5FD4",
};

export const SettingsPage = () => {
  const { t, dir } = useLanguage();

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem("app_categories");
    return saved ? JSON.parse(saved) : defaultCategories;
  });

  const [theme, setTheme] = useState<ThemeSettings>(() => {
    const saved = localStorage.getItem("app_theme");
    return saved ? JSON.parse(saved) : defaultTheme;
  });

  const [newCategory, setNewCategory] = useState({ name: "", color: "#6B7FE3" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ name: string; color: string }>({ name: "", color: "#6B7FE3" });
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [confirmEditId, setConfirmEditId] = useState<string | null>(null);

  // Apply theme to CSS variables
  useEffect(() => {
    const root = document.documentElement;

    // Convert hex to HSL for CSS variables
    const hexToHsl = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16) / 255;
      const g = parseInt(hex.slice(3, 5), 16) / 255;
      const b = parseInt(hex.slice(5, 7), 16) / 255;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let h = 0, s = 0, l = (max + min) / 2;

      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
          case g: h = ((b - r) / d + 2) / 6; break;
          case b: h = ((r - g) / d + 4) / 6; break;
        }
      }

      return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
    };

    root.style.setProperty('--primary', hexToHsl(theme.primaryColor));
    root.style.setProperty('--background', hexToHsl(theme.backgroundColor));
    root.style.setProperty('--card', hexToHsl(theme.cardColor));
    root.style.setProperty('--foreground', hexToHsl(theme.textColor));
    root.style.setProperty('--card-foreground', hexToHsl(theme.textColor));
    root.style.setProperty('--page-title', hexToHsl(theme.pageTitleColor));
    root.style.setProperty('--card-title', hexToHsl(theme.cardTitleColor));
  }, [theme]);

  const saveCategories = () => {
    localStorage.setItem("app_categories", JSON.stringify(categories));
    toast.success(t('success.categorySaved'));
  };

  const saveTheme = () => {
    localStorage.setItem("app_theme", JSON.stringify(theme));
    toast.success(t('success.colorsSaved'));
  };

  const addCategory = () => {
    if (!newCategory.name.trim()) {
      toast.error(t('error.enterCategoryName'));
      return;
    }
    const category: Category = {
      id: Date.now().toString(),
      name: newCategory.name,
      color: newCategory.color,
    };
    setCategories([...categories, category]);
    setNewCategory({ name: "", color: "#6B7FE3" });
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditDraft({ name: cat.name, color: cat.color });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const requestConfirmEdit = () => {
    if (!editDraft.name.trim()) {
      toast.error(t('error.enterCategoryName'));
      return;
    }
    setConfirmEditId(editingId);
  };

  const confirmEdit = () => {
    if (!confirmEditId) return;
    const updated = categories.map(c =>
      c.id === confirmEditId ? { ...c, name: editDraft.name, color: editDraft.color } : c
    );
    setCategories(updated);
    localStorage.setItem("app_categories", JSON.stringify(updated));
    setEditingId(null);
    setConfirmEditId(null);
    toast.success(t('success.categorySaved'));
  };

  const requestDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const confirmDelete = () => {
    if (!deleteTargetId) return;
    const updated = categories.filter(c => c.id !== deleteTargetId);
    setCategories(updated);
    localStorage.setItem("app_categories", JSON.stringify(updated));
    setDeleteTargetId(null);
    toast.success(t('success.categorySaved'));
  };

  const resetTheme = () => {
    setTheme(defaultTheme);
    localStorage.setItem("app_theme", JSON.stringify(defaultTheme));
    toast.success(t('success.colorsReset'));
  };

  const resetCategories = () => {
    setCategories(defaultCategories);
    localStorage.setItem("app_categories", JSON.stringify(defaultCategories));
    toast.success(t('success.categoriesReset'));
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="categories" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="categories" className="gap-2">
            <List className="h-4 w-4" />
            {t('settings.categories')}
          </TabsTrigger>
          <TabsTrigger value="colors" className="gap-2">
            <Palette className="h-4 w-4" />
            {t('settings.colors')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.manageCategories')}</CardTitle>
              <CardDescription>{t('settings.manageCategories.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add new category */}
              <div className="flex gap-3 items-end p-4 bg-muted rounded-lg">
                <div className="flex-1 space-y-2">
                  <Label>{t('settings.categoryName')}</Label>
                  <Input
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    placeholder={t('settings.enterCategoryName')}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('settings.color')}</Label>
                  <Input
                    type="color"
                    value={newCategory.color}
                    onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                    className="w-16 h-10 p-1 cursor-pointer"
                  />
                </div>
                <Button onClick={addCategory} className="gap-2">
                  <Plus className="h-4 w-4" />
                  {t('settings.addCategory')}
                </Button>
              </div>

              {/* Categories list */}
              <div className="space-y-3">
                {categories.map((category) => {
                  const isEditing = editingId === category.id;
                  return (
                    <div key={category.id} className="flex gap-3 items-center p-3 border rounded-lg">
                      <Input
                        value={isEditing ? editDraft.name : category.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        className="flex-1"
                        disabled={!isEditing}
                      />
                      <Input
                        type="color"
                        value={isEditing ? editDraft.color : category.color}
                        onChange={(e) => setEditDraft({ ...editDraft, color: e.target.value })}
                        className="w-16 h-10 p-1 cursor-pointer"
                        disabled={!isEditing}
                      />
                      {isEditing ? (
                        <>
                          <Button variant="default" size="icon" onClick={requestConfirmEdit} title={t('settings.saveCategories')}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={cancelEdit}>
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <Button variant="outline" size="icon" onClick={() => startEdit(category)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => requestDelete(category.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Confirm edit dialog */}
              <AlertDialog open={!!confirmEditId} onOpenChange={(o) => !o && setConfirmEditId(null)}>
                <AlertDialogContent dir={dir}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>تأكيد التعديل</AlertDialogTitle>
                    <AlertDialogDescription>
                      هل أنت متأكد من حفظ التعديلات على هذه الفئة؟
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmEdit}>تأكيد</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Confirm delete dialog */}
              <AlertDialog open={!!deleteTargetId} onOpenChange={(o) => !o && setDeleteTargetId(null)}>
                <AlertDialogContent dir={dir}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
                    <AlertDialogDescription>
                      سيتم حذف هذه الفئة نهائياً. لا يمكن التراجع عن هذا الإجراء.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      حذف
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <div className="flex gap-3 pt-4">
                <Button onClick={saveCategories} className="gap-2">
                  <Save className="h-4 w-4" />
                  {t('settings.saveCategories')}
                </Button>
                <Button variant="outline" onClick={resetCategories}>
                  {t('settings.resetToDefault')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="colors" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.customizeColors')}</CardTitle>
              <CardDescription>{t('settings.customizeColors.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.primaryColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.primaryColor}
                      onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.primaryColor}
                      onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.backgroundColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.backgroundColor}
                      onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.backgroundColor}
                      onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.cardColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.cardColor}
                      onChange={(e) => setTheme({ ...theme, cardColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.cardColor}
                      onChange={(e) => setTheme({ ...theme, cardColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.textColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.textColor}
                      onChange={(e) => setTheme({ ...theme, textColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.textColor}
                      onChange={(e) => setTheme({ ...theme, textColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.pageTitleColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.pageTitleColor}
                      onChange={(e) => setTheme({ ...theme, pageTitleColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.pageTitleColor}
                      onChange={(e) => setTheme({ ...theme, pageTitleColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-medium">{t('settings.cardTitleColor')}</Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="color"
                      value={theme.cardTitleColor}
                      onChange={(e) => setTheme({ ...theme, cardTitleColor: e.target.value })}
                      className="w-20 h-12 p-1 cursor-pointer"
                    />
                    <Input
                      value={theme.cardTitleColor}
                      onChange={(e) => setTheme({ ...theme, cardTitleColor: e.target.value })}
                      className="flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="p-6 rounded-lg border-2 border-dashed space-y-4" style={{ backgroundColor: theme.backgroundColor }}>
                <h2 className="text-2xl font-bold" style={{ color: theme.pageTitleColor }}>{t('settings.preview.pageTitle')}</h2>
                <div className="p-4 rounded-lg" style={{ backgroundColor: theme.cardColor }}>
                  <h3 className="text-lg font-bold mb-2" style={{ color: theme.cardTitleColor }}>{t('settings.preview.cardTitle')}</h3>
                  <p style={{ color: theme.textColor }}>{t('settings.preview.sampleText')}</p>
                  <Button className="mt-3" style={{ backgroundColor: theme.primaryColor }}>
                    {t('settings.preview.button')}
                  </Button>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={saveTheme} className="gap-2">
                  <Save className="h-4 w-4" />
                  {t('settings.saveColors')}
                </Button>
                <Button variant="outline" onClick={resetTheme}>
                  {t('settings.resetToDefault')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Loader2, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CostForm } from "@/components/CostForm";
import { useLanguage } from "@/contexts/LanguageContext";

const CATEGORIES = [
  "راتب الحارس", "حديد", "رمل", "خرسانة", "طابوق",
  "التهوية والغاز", "الكهرباء", "الحفر والدفن", "مواد بناء",
  "الماء", "الإشراف", "المكتب الهندسي", "المقاول", "الصحي", "التكييف"
];

interface ExtractedItem {
  name: string;
  value: number;
  date: string;
  category: string;
}

interface ImageUploadAnalysisProps {
  onSuccess: () => void;
}

export function ImageUploadAnalysis({ onSuccess }: ImageUploadAnalysisProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedItems, setExtractedItems] = useState<ExtractedItem[]>([]);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const { t, dir } = useLanguage();

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error(t('error.selectImage'));
      return;
    }

    // Validate file size (max 20MB)
    if (file.size > 20 * 1024 * 1024) {
      toast.error(t('error.imageTooLarge'));
      return;
    }

    setIsAnalyzing(true);

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Image = reader.result as string;
        setSelectedImage(base64Image);

        // Call the edge function
        const { data, error } = await supabase.functions.invoke("analyze-receipt", {
          body: { imageBase64: base64Image },
        });

        if (error) {
          console.error("Error analyzing image:", error);
          toast.error(t('error.analysisFailed'));
          setIsAnalyzing(false);
          return;
        }

        if (data?.items && data.items.length > 0) {
          setExtractedItems(data.items);
          setShowConfirmDialog(true);
          toast.success(`${t('upload.extracted')} (${data.items.length})`);
        } else {
          toast.error(t('error.noDataInImage'));
        }

        setIsAnalyzing(false);
      };

      reader.onerror = () => {
        toast.error(t('error.analysisFailed'));
        setIsAnalyzing(false);
      };
    } catch (error) {
      console.error("Error:", error);
      toast.error(t('common.error'));
      setIsAnalyzing(false);
    }

    // Reset input
    event.target.value = "";
  };

  const handleConfirmAdd = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        toast.error(t('error.loginRequired'));
        return;
      }

      // Add user_id to each item
      const itemsWithUserId = extractedItems.map(item => ({
        ...item,
        user_id: user.id
      }));

      const { error } = await supabase
        .from("construction_costs")
        .insert(itemsWithUserId);

      if (error) throw error;

      toast.success(t('success.added'));
      setShowConfirmDialog(false);
      setExtractedItems([]);
      setSelectedImage(null);
      onSuccess();
    } catch (error) {
      console.error("Error adding items:", error);
      toast.error(t('error.addFailed'));
    }
  };

  return (
    <>
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-muted-foreground" />
            <h3 className="font-semibold">{t('upload.title')}</h3>
          </div>

          <p className="text-sm text-muted-foreground">
            {t('upload.description')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="relative w-full h-24 border-dashed border-2"
              disabled={isAnalyzing}
              onClick={() => document.getElementById("receipt-upload")?.click()}
            >
              <div className="flex flex-col items-center gap-2">
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span>{t('upload.analyzing')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6" />
                    <span>{t('upload.button')}</span>
                  </>
                )}
              </div>
            </Button>

            <Button
              variant="outline"
              className="relative w-full h-24 border-dashed border-2"
              onClick={() => setShowManualForm(!showManualForm)}
            >
              <div className="flex flex-col items-center gap-2">
                <PlusCircle className="h-6 w-6" />
                <span>{t('upload.manual')}</span>
              </div>
            </Button>

            <input
              id="receipt-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
          </div>
        </div>
      </Card>

      {showManualForm && (
        <CostForm onSuccess={() => {
          onSuccess();
          setShowManualForm(false);
        }} />
      )}

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={dir}>
          <DialogHeader>
            <DialogTitle>{t('upload.confirm.title')}</DialogTitle>
            <DialogDescription>
              {t('upload.confirm.description')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {selectedImage && (
              <div className="rounded-lg overflow-hidden border">
                <img
                  src={selectedImage}
                  alt="Uploaded invoice"
                  className="w-full h-auto max-h-64 object-contain"
                />
              </div>
            )}

            <div className="space-y-4">
              <Label>{t('upload.extracted')} ({extractedItems.length})</Label>
              {extractedItems.map((item, index) => (
                <Card key={index} className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">{t('costs.item')}</Label>
                      <Input
                        value={item.name}
                        onChange={(e) => {
                          const updated = [...extractedItems];
                          updated[index] = { ...updated[index], name: e.target.value };
                          setExtractedItems(updated);
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">{t('costs.value')}</Label>
                      <Input
                        type="number"
                        value={item.value}
                        onChange={(e) => {
                          const updated = [...extractedItems];
                          updated[index] = { ...updated[index], value: Number(e.target.value) };
                          setExtractedItems(updated);
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">{t('costs.date')}</Label>
                      <Input
                        type="date"
                        value={item.date}
                        onChange={(e) => {
                          const updated = [...extractedItems];
                          updated[index] = { ...updated[index], date: e.target.value };
                          setExtractedItems(updated);
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">{t('costs.category')}</Label>
                      <Select
                        value={item.category}
                        onValueChange={(value) => {
                          const updated = [...extractedItems];
                          updated[index] = { ...updated[index], category: value };
                          setExtractedItems(updated);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowConfirmDialog(false);
                setExtractedItems([]);
                setSelectedImage(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={handleConfirmAdd}>
              {t('upload.confirm.button')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

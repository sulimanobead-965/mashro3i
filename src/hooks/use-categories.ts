import { useEffect, useState } from "react";

export interface Category {
  id: string;
  name: string;
  color: string;
}

const STORAGE_KEY = "app_categories";
const CHANGE_EVENT = "app-categories-changed";

const PALETTE = ["#6B7FE3", "#8B9BEB", "#4A5FD4", "#A5B4F5", "#3A4FC4"];

export const DEFAULT_CATEGORY_NAMES = [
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
  "أخرى",
];

export const defaultCategories: Category[] = DEFAULT_CATEGORY_NAMES.map((name, i) => ({
  id: String(i + 1),
  name,
  color: PALETTE[i % PALETTE.length],
}));

export const loadCategories = (): Category[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fall back to defaults
  }
  return defaultCategories;
};

export const saveCategories = (categories: Category[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // storage unavailable; keep in memory only
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

/** Category names from Settings, kept in sync across the app. */
export const useCategoryNames = (): string[] => {
  const [names, setNames] = useState<string[]>(() => loadCategories().map((c) => c.name));

  useEffect(() => {
    const refresh = () => setNames(loadCategories().map((c) => c.name));
    window.addEventListener(CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return names;
};

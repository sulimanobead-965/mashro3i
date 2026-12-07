import { Camera, Receipt, Wallet, BarChart3, Settings, KeyRound, type LucideIcon } from "lucide-react";

export type HomeSection = "invoice" | "costs" | "budget" | "reports";
type IconKey = HomeSection | "settings" | "assets";

// 3D icons (from Higgsfield) are picked up automatically when a file named
// src/assets/icons/<section>.png exists; otherwise a line icon is shown.
const images = import.meta.glob("@/assets/icons/*.png", { eager: true, import: "default" }) as Record<string, string>;
const imageFor = (key: IconKey, plain: boolean) =>
  Object.entries(images).find(([path]) => path.endsWith(`/${key}${plain ? "-plain" : ""}.png`))?.[1];

const fallback: Record<IconKey, LucideIcon> = {
  settings: Settings,
  assets: KeyRound,
  invoice: Camera,
  costs: Receipt,
  budget: Wallet,
  reports: BarChart3,
};

export const HomeIcon = ({ section, size = 40, plain = false }: { section: IconKey; size?: number; plain?: boolean }) => {
  const src = imageFor(section, plain);
  if (src) {
    return <img src={src} alt="" aria-hidden="true" style={{ width: size, height: size }} className="object-contain" />;
  }
  const Icon = fallback[section];
  return <Icon aria-hidden="true" style={{ width: size * 0.6, height: size * 0.6 }} strokeWidth={1.8} />;
};

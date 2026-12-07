import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const formatKwd = (value: number, digits = 2) =>
  `${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })} د.ك`;

export const StatCard = ({
  label,
  value,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "primary" | "success" | "warning";
  className?: string;
}) => {
  const toneClass = {
    default: "text-foreground",
    primary: "text-[#B7791F]",
    success: "text-emerald-700",
    warning: "text-orange-700",
  }[tone];
  return (
    <div className={cn("flex min-h-[96px] min-w-0 flex-col justify-between gap-1.5 rounded-2xl border bg-card p-4 shadow-sm", className)}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn("whitespace-nowrap text-xl font-bold leading-tight sm:text-2xl", toneClass)} dir="ltr" style={{ textAlign: "right" }}>
        {value}
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
};

export const Bar = ({ value, max, color = "#F2AE1C", track = "hsl(var(--muted))" }: { value: number; max: number; color?: string; track?: string }) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ background: track }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
};

export const SplitBar = ({ paid, total }: { paid: number; total: number }) => {
  const pct = total > 0 ? Math.max(0, Math.min(100, (paid / total) * 100)) : 0;
  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-orange-200">
      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
    </div>
  );
};

export const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 className="text-lg font-bold text-foreground">{children}</h2>
    {action}
  </div>
);

export type ObligationStatus = "unpaid" | "pending" | "paid" | "overdue";

interface ObligationLike {
  amount: number;
  paid_amount?: number | null;
  status: string;
}

/**
 * The status shown to the user, worked out from the amounts so that an
 * obligation with nothing paid reads "unpaid" rather than "partially paid".
 * "overdue" is kept unless the obligation has been fully paid.
 */
export const getObligationStatus = (o: ObligationLike): ObligationStatus => {
  const paid = o.paid_amount || 0;
  if (o.amount > 0 && paid >= o.amount) return "paid";
  if (o.status === "overdue") return "overdue";
  if (o.status === "paid") return "paid";
  if (paid > 0) return "pending";
  return "unpaid";
};

/** Status to store when an obligation is added or a payment changes it. */
export const statusFromAmounts = (amount: number, paid: number, current?: string): ObligationStatus => {
  if (amount > 0 && paid >= amount) return "paid";
  if (current === "overdue") return "overdue";
  if (paid > 0) return "pending";
  return "unpaid";
};

export const obligationStatusLabelsAr: Record<ObligationStatus, string> = {
  unpaid: "غير مدفوع",
  pending: "مدفوع جزئياً",
  paid: "مدفوع",
  overdue: "متأخر",
};

export const obligationStatusLabelsEn: Record<ObligationStatus, string> = {
  unpaid: "Unpaid",
  pending: "Partially Paid",
  paid: "Paid",
  overdue: "Overdue",
};

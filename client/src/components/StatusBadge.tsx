import { cn } from "@/lib/utils";

const styles = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-100 text-rose-700 border-rose-200",
  normale: "bg-blue-50 text-blue-700 border-blue-200",
  urgence: "bg-red-50 text-red-700 border-red-200",
  dentaire: "bg-purple-50 text-purple-700 border-purple-200",
};

const labels: Record<string, string> = {
  pending: "En attente",
  approved: "Approuvé",
  rejected: "Refusé",
  normale: "Normale",
  urgence: "Urgence",
  dentaire: "Dentaire",
};

interface StatusBadgeProps {
  status: keyof typeof styles;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn(
      "px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wider",
      styles[status] || "bg-gray-100 text-gray-700 border-gray-200",
      className
    )}>
      {labels[status] || status}
    </span>
  );
}

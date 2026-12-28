type ModerationStatus = "pending" | "approved" | "rejected";

type StatusBadgeProps = {
  readonly status: ModerationStatus;
  readonly className?: string;
};

const statusStyles: Record<ModerationStatus, { readonly label: string; readonly className: string }> = {
  pending: {
    label: "Pending review",
    className: "bg-amber-100 text-amber-800",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-100 text-emerald-700",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-100 text-red-700",
  },
};

/** Pill badge for a listing's or application's moderation status. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = statusStyles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}${className ? ` ${className}` : ""}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status === "pending"
            ? "bg-amber-500"
            : status === "approved"
              ? "bg-emerald-500"
              : "bg-red-500"
        }`}
      />
      {style.label}
    </span>
  );
}

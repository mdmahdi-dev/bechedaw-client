"use client";

import { useEffect, useState } from "react";
import { ApiError, fetchAdminStats, type AdminStats } from "@/lib/api";

type QueueTab = "applications" | "listings";

type StatsPanelProps = {
  /** Opens a queue tab pre-filtered to `status` ("" = every status). */
  readonly onOpenQueue: (queue: QueueTab, status: string) => void;
};

type LoadState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | { readonly phase: "ready"; readonly stats: AdminStats };

type Tone = "neutral" | "pending" | "approved" | "rejected";

const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-zinc-900",
  pending: "text-amber-600",
  approved: "text-emerald-600",
  rejected: "text-red-600",
};

type StatCardSpec = {
  readonly label: string;
  readonly value: number;
  readonly tone: Tone;
  /** When present the card becomes a button that opens the matching queue. */
  readonly onClick?: () => void;
  readonly hint?: string;
};

/** One number tile — a button only when it can navigate somewhere. */
function StatCard({ label, value, tone, onClick, hint }: StatCardSpec) {
  const body = (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${TONE_TEXT[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-400">{hint}</p>}
    </>
  );

  if (!onClick) {
    return <div className="rounded-xl border border-zinc-200 bg-white p-4">{body}</div>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-zinc-200 bg-white p-4 text-left transition hover:border-zinc-300 hover:shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
    >
      {body}
    </button>
  );
}

function StatGrid({
  title,
  description,
  cards,
}: {
  readonly title: string;
  readonly description: string;
  readonly cards: readonly StatCardSpec[];
}) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>
    </section>
  );
}

/**
 * Overview tab: live counters for both moderation queues and the account
 * mix, straight from `GET /api/admin/stats`. The queue tiles are
 * navigation — clicking one opens the matching queue already filtered.
 */
export function AdminStatsPanel({ onOpenQueue }: StatsPanelProps) {
  const [loaded, setLoaded] = useState<(LoadState & { readonly key: number }) | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchAdminStats(controller.signal)
      .then((stats) => setLoaded({ key: retryToken, phase: "ready", stats }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          key: retryToken,
          phase: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading the statistics.",
        });
      });

    return () => controller.abort();
  }, [retryToken]);

  const state: LoadState =
    loaded && loaded.key === retryToken ? loaded : { phase: "loading" };

  if (state.phase === "loading") {
    return (
      <div aria-hidden="true" className="space-y-6">
        {[0, 1].map((group) => (
          <div key={group}>
            <div className="h-4 w-40 animate-pulse rounded bg-zinc-200" />
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((card) => (
                <div key={card} className="h-24 animate-pulse rounded-xl bg-zinc-100" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (state.phase === "error") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{state.message}</p>
          <button
            type="button"
            onClick={() => setRetryToken((token) => token + 1)}
            className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { applications, listings, users } = state.stats;

  return (
    <div className="space-y-8">
      <StatGrid
        title="Seller applications"
        description="Everything waiting on a review decision. Tiles open the queue pre-filtered."
        cards={[
          {
            label: "Pending",
            value: applications.pending,
            tone: "pending",
            onClick: () => onOpenQueue("applications", "pending"),
            hint: applications.pending > 0 ? "Needs review" : "Queue clear",
          },
          {
            label: "Approved",
            value: applications.approved,
            tone: "approved",
            onClick: () => onOpenQueue("applications", "approved"),
            hint: "Sellers granted",
          },
          {
            label: "Rejected",
            value: applications.rejected,
            tone: "rejected",
            onClick: () => onOpenQueue("applications", "rejected"),
          },
          {
            label: "Total",
            value: applications.pending + applications.approved + applications.rejected,
            tone: "neutral",
            onClick: () => onOpenQueue("applications", "all"),
          },
        ]}
      />

      <StatGrid
        title="Listings"
        description="The moderation queue and the state of the public catalog."
        cards={[
          {
            label: "Pending",
            value: listings.pending,
            tone: "pending",
            onClick: () => onOpenQueue("listings", "pending"),
            hint: listings.pending > 0 ? "Needs review" : "Queue clear",
          },
          {
            label: "Live",
            value: listings.approved,
            tone: "approved",
            onClick: () => onOpenQueue("listings", "approved"),
            hint: "Visible to buyers",
          },
          {
            label: "Rejected",
            value: listings.rejected,
            tone: "rejected",
            onClick: () => onOpenQueue("listings", "rejected"),
          },
          {
            label: "Total",
            value: listings.pending + listings.approved + listings.rejected,
            tone: "neutral",
            onClick: () => onOpenQueue("listings", "all"),
          },
        ]}
      />

      <StatGrid
        title="Community"
        description="Accounts by role. There is no queue behind these tiles."
        cards={[
          { label: "Sellers", value: users.seller, tone: "neutral" },
          { label: "Buyers", value: users.buyer, tone: "neutral" },
          { label: "Admins", value: users.admin, tone: "neutral" },
          {
            label: "Total accounts",
            value: users.buyer + users.seller + users.admin,
            tone: "neutral",
          },
        ]}
      />
    </div>
  );
}

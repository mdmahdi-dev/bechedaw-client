"use client";

import { useState } from "react";

type ReviewAction = "approve" | "reject";

type ReviewPanelProps = {
  /** Stable id of the row being reviewed — used to label the note field. */
  readonly id: string;
  /** Drives the copy: "application" or "listing". */
  readonly subject: "application" | "listing";
  readonly action: ReviewAction;
  /** True while the request is in flight (buttons disabled, labels change). */
  readonly busy: boolean;
  /** Failure from the last attempt; stays visible until the next try. */
  readonly error: string | null;
  readonly onConfirm: (note: string) => void;
  readonly onCancel: () => void;
};

/** Matches the API's review-note cap (1000 characters). */
const MAX_NOTE_LENGTH = 1000;

/**
 * Inline approve/reject form rendered under the row being reviewed.
 *
 * The note is optional — the API stores it on the review trail either way —
 * but the reject copy nudges hard for one, because that note is what the
 * applicant/seller sees as the reason. The trimmed value is handed back
 * verbatim; an empty string becomes `null` server-side.
 */
export function ReviewPanel({
  id,
  subject,
  action,
  busy,
  error,
  onConfirm,
  onCancel,
}: ReviewPanelProps) {
  const [note, setNote] = useState("");
  const rejecting = action === "reject";
  const noteId = `review-note-${id}`;

  return (
    <div
      className={`mt-3 rounded-xl border px-4 py-3.5 ${
        rejecting ? "border-red-100 bg-red-50/70" : "border-emerald-100 bg-emerald-50/70"
      }`}
    >
      <p className="text-sm font-semibold text-zinc-900">
        {rejecting ? `Reject this ${subject}` : `Approve this ${subject}`}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-2.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <label htmlFor={noteId} className="mt-3 block text-xs font-semibold text-zinc-700">
        Review note {rejecting ? "" : "(optional)"}
      </label>
      <textarea
        id={noteId}
        rows={3}
        value={note}
        maxLength={MAX_NOTE_LENGTH}
        onChange={(event) => setNote(event.target.value)}
        placeholder={
          rejecting
            ? `Explain what needs to change — the ${subject === "listing" ? "seller" : "applicant"} will see it as the reason.`
            : "Add a note for the review trail."
        }
        className="mt-1.5 w-full resize-y rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
      />
      <p className="mt-1 text-xs text-zinc-500">
        Stored on the {subject}&apos;s review trail. {MAX_NOTE_LENGTH} characters max.
      </p>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onConfirm(note.trim())}
          disabled={busy}
          className={`inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
            rejecting ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"
          }`}
        >
          {busy
            ? rejecting
              ? "Rejecting…"
              : "Approving…"
            : rejecting
              ? "Yes, reject"
              : "Yes, approve"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="inline-flex h-9 items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ApiError,
  createSellerApplication,
  fetchMySellerApplications,
  type CreateSellerApplicationInput,
  type SellerApplication,
} from "@/lib/api";
import { formatDate } from "@/lib/browse";
import { StatusBadge } from "@/components/status-badge";
import { useSellerUser } from "@/components/seller-gate";

/* ------------------------------------------------------------------ *
 * Field primitives — same visual language as auth-form.tsx
 * ------------------------------------------------------------------ */

type FieldProps = {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: string;
  readonly type?: string;
  readonly placeholder?: string;
  readonly hint?: string;
};

function TextField({ id, label, value, onChange, error, type = "text", placeholder, hint }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={error !== undefined}
        className={`w-full rounded-xl border px-4 py-3 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:outline-none focus:ring-4 ${
          error !== undefined
            ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
            : "border-zinc-200 focus:border-emerald-500 focus:ring-emerald-500/10"
        }`}
      />
      <p
        className={`mt-1.5 text-xs ${error !== undefined ? "font-medium text-red-600" : "text-zinc-400"}`}
      >
        {error ?? hint}
      </p>
    </div>
  );
}

type TextAreaFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly error?: string;
  readonly placeholder?: string;
  readonly hint?: string;
  readonly rows?: number;
};

function TextAreaField({ id, label, value, onChange, error, placeholder, hint, rows = 5 }: TextAreaFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={error !== undefined}
        className={`w-full resize-y rounded-xl border px-4 py-3 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:outline-none focus:ring-4 ${
          error !== undefined
            ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
            : "border-zinc-200 focus:border-emerald-500 focus:ring-emerald-500/10"
        }`}
      />
      <p
        className={`mt-1.5 text-xs ${error !== undefined ? "font-medium text-red-600" : "text-zinc-400"}`}
      >
        {error ?? hint}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Client-side validation (mirrors the server's rules)
 * ------------------------------------------------------------------ */

type FormValues = {
  storeName: string;
  businessDescription: string;
  contactEmail: string;
  phone: string;
  reason: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  const storeName = values.storeName.trim();
  const businessDescription = values.businessDescription.trim();
  const contactEmail = values.contactEmail.trim();
  const phone = values.phone.trim();

  if (!storeName) {
    errors.storeName = "Store name is required.";
  } else if (storeName.length < 3 || storeName.length > 100) {
    errors.storeName = "Store name must be between 3 and 100 characters.";
  }

  if (!businessDescription) {
    errors.businessDescription = "Business description is required.";
  } else if (businessDescription.length < 10 || businessDescription.length > 2000) {
    errors.businessDescription = "Business description must be between 10 and 2000 characters.";
  }

  if (contactEmail && contactEmail.length > 254) {
    errors.contactEmail = "Contact email must be at most 254 characters.";
  } else if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
    errors.contactEmail = "Contact email must be a valid email address.";
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    errors.phone = "Phone must be a valid phone number.";
  }

  if (values.reason.trim().length > 1000) {
    errors.reason = "Reason must be at most 1000 characters.";
  }

  return errors;
}

const EMPTY_VALUES: FormValues = {
  storeName: "",
  businessDescription: "",
  contactEmail: "",
  phone: "",
  reason: "",
};

/* ------------------------------------------------------------------ *
 * Application history
 * ------------------------------------------------------------------ */

function ApplicationRow({ application }: { readonly application: SellerApplication }) {
  return (
    <li className="rounded-xl border border-zinc-200 bg-white px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-zinc-900">{application.storeName}</p>
        <StatusBadge status={application.status} />
      </div>
      <p className="mt-1 text-xs text-zinc-500">Submitted {formatDate(application.createdAt)}</p>
      {application.reviewedAt && (
        <p className="mt-0.5 text-xs text-zinc-500">
          Reviewed {formatDate(application.reviewedAt)}
        </p>
      )}
      {application.reviewNote && (
        <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-5 text-zinc-600">
          <span className="font-medium text-zinc-700">Reviewer note: </span>
          {application.reviewNote}
        </p>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ *
 * Main component
 * ------------------------------------------------------------------ */

type Phase =
  | { readonly kind: "loading" }
  | { readonly kind: "error"; readonly message: string }
  | { readonly kind: "ready" };

/**
 * The `/sell` page body: apply to sell (buyers) or track application
 * status (everyone). The API is the source of truth — we render whatever
 * `GET /api/seller-applications/mine` says, newest first.
 */
export function SellerApplicationPanel() {
  const user = useSellerUser();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [retryToken, setRetryToken] = useState(0);

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetchMySellerApplications(controller.signal)
      .then((list) => {
        setApplications(list);
        setPhase({ kind: "ready" });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setPhase({
          kind: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading your applications.",
        });
      });

    return () => controller.abort();
  }, [retryToken]);

  if (phase.kind === "loading") {
    return (
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-zinc-200" />
        <div className="h-48 w-full animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (phase.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{phase.message}</p>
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

  const latest = applications[0];
  const isSeller = user.role === "seller";
  const isAdmin = user.role === "admin";
  const pending = latest?.status === "pending";
  const rejected = latest?.status === "rejected";
  const canApply = !isSeller && !isAdmin && !pending && (applications.length === 0 || rejected);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const contactEmail = values.contactEmail.trim();
    const phone = values.phone.trim();
    const reason = values.reason.trim();
    const input: CreateSellerApplicationInput = {
      storeName: values.storeName.trim(),
      businessDescription: values.businessDescription.trim(),
      ...(contactEmail ? { contactEmail } : {}),
      ...(phone ? { phone } : {}),
      ...(reason ? { reason } : {}),
    };

    setIsSubmitting(true);
    try {
      const application = await createSellerApplication(input);
      setApplications((current) => [application, ...current]);
      setValues(EMPTY_VALUES);
      setShowForm(false);
    } catch (reason: unknown) {
      if (reason instanceof ApiError) {
        // 409 means someone else submitted in the meantime — reload the
        // status so the UI reflects reality instead of a stale form.
        if (reason.status === 409) {
          setRetryToken((token) => token + 1);
          setFormError(reason.message);
        } else {
          setFormError(reason.message);
        }
      } else {
        setFormError("Unable to reach the server. Check your connection and try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const form = (
    <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <TextField
        id="storeName"
        label="Store name"
        value={values.storeName}
        onChange={(value) => setValues((current) => ({ ...current, storeName: value }))}
        error={fieldErrors.storeName}
        placeholder="e.g. Sunrise Electronics"
        hint="3–100 characters. This is shown to buyers."
      />

      <TextAreaField
        id="businessDescription"
        label="Business description"
        value={values.businessDescription}
        onChange={(value) => setValues((current) => ({ ...current, businessDescription: value }))}
        error={fieldErrors.businessDescription}
        placeholder="What do you sell, and what makes your store special?"
        hint="10–2000 characters."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="contactEmail"
          label="Contact email (optional)"
          type="email"
          value={values.contactEmail}
          onChange={(value) => setValues((current) => ({ ...current, contactEmail: value }))}
          error={fieldErrors.contactEmail}
          placeholder="you@example.com"
          hint="Defaults to your account email."
        />
        <TextField
          id="phone"
          label="Phone (optional)"
          type="tel"
          value={values.phone}
          onChange={(value) => setValues((current) => ({ ...current, phone: value }))}
          error={fieldErrors.phone}
          placeholder="+1 555 123 4567"
          hint="7–20 characters."
        />
      </div>

      <TextAreaField
        id="reason"
        label="Why do you want to sell on Bechedaw? (optional)"
        value={values.reason}
        onChange={(value) => setValues((current) => ({ ...current, reason: value }))}
        error={fieldErrors.reason}
        placeholder="Tell us a little about your business and why you'd like to join."
        hint="Up to 1000 characters."
        rows={4}
      />

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Submitting…" : "Submit application"}
        </button>
        {applications.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setFormError(null);
              setFieldErrors({});
            }}
            className="text-sm font-medium text-zinc-500 transition hover:text-zinc-700"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );

  return (
    <div>
      {/* Current status summary */}
      {isSeller ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-zinc-900">You&apos;re an approved seller</h2>
            <StatusBadge status="approved" />
          </div>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-600">
            Your seller privileges are active. Head to your dashboard to create listings and track
            their moderation status.
          </p>
          <Link
            href="/sell/dashboard"
            className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
          >
            Open seller dashboard
          </Link>
        </div>
      ) : isAdmin ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-6">
          <h2 className="text-lg font-semibold text-zinc-900">Admin account</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-500">
            Your account already has full privileges — seller applications are reviewed from the
            admin queue, so there&apos;s nothing to apply for here.
          </p>
          <Link
            href="/admin"
            className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
          >
            Open admin dashboard
          </Link>
        </div>
      ) : pending ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-zinc-900">Application under review</h2>
            <StatusBadge status="pending" />
          </div>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-600">
            Thanks for applying! Our team is reviewing your application — you&apos;ll be able to
            create listings as soon as it&apos;s approved. Submitted {formatDate(latest!.createdAt)}.
          </p>
        </div>
      ) : rejected ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-zinc-900">Application not approved</h2>
            <StatusBadge status="rejected" />
          </div>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-600">
            {latest!.reviewNote ??
              "Your application wasn't approved this time. You're welcome to apply again with more details."}
          </p>
          {!showForm && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
            >
              Apply again
            </button>
          )}
        </div>
      ) : canApply && !showForm ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-6">
          <h2 className="text-lg font-semibold text-zinc-900">Start selling on Bechedaw</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-500">
            Create an application to become a seller. Once approved you can publish listings, manage
            your store, and reach thousands of buyers.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
          >
            Apply to sell
          </button>
        </div>
      ) : null}

      {/* Inline form (new application or re-application) */}
      {canApply && showForm && (
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white px-6 py-6">
          <h2 className="text-lg font-semibold text-zinc-900">
            {rejected ? "Apply again" : "Seller application"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Tell us about your store — our team reviews every application.
          </p>
          {form}
        </div>
      )}

      {/* History */}
      {applications.length > 0 && (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-zinc-900">Application history</h2>
          <ul className="mt-3 space-y-3">
            {applications.map((application) => (
              <ApplicationRow key={application.id} application={application} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

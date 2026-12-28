"use client";

import { useState, type FormEvent } from "react";
import {
  ApiError,
  createListing,
  updateListing,
  type Listing,
  type ListingCategory,
  type ListingCondition,
} from "@/lib/api";

const CATEGORY_OPTIONS: ReadonlyArray<{ readonly value: ListingCategory; readonly label: string }> = [
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "home", label: "Home" },
  { value: "beauty", label: "Beauty" },
  { value: "sports", label: "Sports" },
  { value: "books", label: "Books" },
  { value: "toys", label: "Toys" },
  { value: "grocery", label: "Grocery" },
  { value: "automotive", label: "Automotive" },
  { value: "other", label: "Other" },
];

const CONDITION_OPTIONS: ReadonlyArray<{ readonly value: ListingCondition; readonly label: string }> = [
  { value: "new", label: "New" },
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
];

const MAX_IMAGES = 10;

type FormValues = {
  title: string;
  description: string;
  category: ListingCategory | "";
  condition: ListingCondition | "";
  price: string;
  location: string;
};

type FieldErrors = Partial<Record<keyof FormValues | `image${number}`, string>>;

function validate(values: FormValues, images: readonly string[]): FieldErrors {
  const errors: FieldErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const location = values.location.trim();

  if (!title) {
    errors.title = "Title is required.";
  } else if (title.length < 3 || title.length > 120) {
    errors.title = "Title must be between 3 and 120 characters.";
  }

  if (!description) {
    errors.description = "Description is required.";
  } else if (description.length < 10 || description.length > 5000) {
    errors.description = "Description must be between 10 and 5000 characters.";
  }

  if (!values.category) errors.category = "Category is required.";
  if (!values.condition) errors.condition = "Condition is required.";

  if (!values.price.trim()) {
    errors.price = "Price is required.";
  } else {
    const price = Number(values.price);
    if (!Number.isFinite(price)) {
      errors.price = "Price must be a number.";
    } else if (price <= 0) {
      errors.price = "Price must be greater than 0.";
    } else if (price > 1_000_000_000) {
      errors.price = "Price must be at most 1000000000.";
    }
  }

  if (!location) {
    errors.location = "Location is required.";
  } else if (location.length < 2 || location.length > 200) {
    errors.location = "Location must be between 2 and 200 characters.";
  }

  images.forEach((raw, index) => {
    const url = raw.trim();
    if (!url) {
      errors[`image${index}`] = `Image ${index + 1} must not be empty.`;
      return;
    }
    if (url.length > 2048) {
      errors[`image${index}`] = `Image ${index + 1} must be at most 2048 characters.`;
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      errors[`image${index}`] = `Image ${index + 1} must be a valid URL.`;
      return;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      errors[`image${index}`] = `Image ${index + 1} must be an http(s) URL.`;
    }
  });

  return errors;
}

type Props = {
  readonly mode: "create" | "edit";
  /** Pre-filled values when editing an existing listing. */
  readonly initial?: Listing;
  readonly onSaved: (listing: Listing) => void;
  readonly onCancel?: () => void;
};

/**
 * Create/edit form for a listing. The API takes image URLs (there is no
 * upload endpoint), so each image is an editable URL row with a live
 * preview. Edits always reset the listing to `pending` — the banner says
 * so up front.
 */
export function ListingForm({ mode, initial, onSaved, onCancel }: Props) {
  const [values, setValues] = useState<FormValues>({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    category: initial?.category ?? "",
    condition: initial?.condition ?? "",
    price: initial ? String(initial.price) : "",
    location: initial?.location ?? "",
  });
  const [images, setImages] = useState<string[]>(initial ? [...initial.images] : [""]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateImage(index: number, value: string) {
    setImages((current) => current.map((image, i) => (i === index ? value : image)));
    setFieldErrors((current) => {
      const key = `image${index}` as const;
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    // Trailing empty rows are ignored (the "add image" row starts empty).
    const cleanedImages = images.map((image) => image.trim()).filter((image) => image.length > 0);

    const errors = validate(values, cleanedImages);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category as ListingCategory,
      condition: values.condition as ListingCondition,
      price: Number(values.price),
      location: values.location.trim(),
      images: cleanedImages,
    };

    setIsSubmitting(true);
    try {
      const listing =
        mode === "create" ? await createListing(payload) : await updateListing(initial!.id, payload);
      onSaved(listing);
    } catch (reason: unknown) {
      if (reason instanceof ApiError) {
        setFormError(reason.message);
      } else {
        setFormError("Unable to reach the server. Check your connection and try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border px-4 py-3 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:outline-none focus:ring-4 ${
      hasError
        ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
        : "border-zinc-200 focus:border-emerald-500 focus:ring-emerald-500/10"
    }`;

  const labelClass = "mb-1.5 block text-sm font-medium text-zinc-700";
  const messageClass = (hasError: boolean) =>
    `mt-1.5 text-xs ${hasError ? "font-medium text-red-600" : "text-zinc-400"}`;

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      {mode === "edit" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          Saving changes sends your listing back to <strong>pending review</strong> — it will be
          hidden from the marketplace until a moderator approves it again.
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <div>
        <label htmlFor="listing-title" className={labelClass}>
          Title
        </label>
        <input
          id="listing-title"
          type="text"
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          placeholder="e.g. PlayStation 5 Slim — brand new"
          aria-invalid={fieldErrors.title !== undefined}
          className={inputClass(fieldErrors.title !== undefined)}
        />
        <p className={messageClass(fieldErrors.title !== undefined)}>
          {fieldErrors.title ?? "3–120 characters."}
        </p>
      </div>

      <div>
        <label htmlFor="listing-description" className={labelClass}>
          Description
        </label>
        <textarea
          id="listing-description"
          rows={6}
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          placeholder="Describe the item's condition, what's included, and why a buyer would love it."
          aria-invalid={fieldErrors.description !== undefined}
          className={`${inputClass(fieldErrors.description !== undefined)} resize-y`}
        />
        <p className={messageClass(fieldErrors.description !== undefined)}>
          {fieldErrors.description ?? "10–5000 characters."}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="listing-category" className={labelClass}>
            Category
          </label>
          <select
            id="listing-category"
            value={values.category}
            onChange={(event) => update("category", event.target.value as ListingCategory | "")}
            aria-invalid={fieldErrors.category !== undefined}
            className={inputClass(fieldErrors.category !== undefined)}
          >
            <option value="">Select a category</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className={messageClass(fieldErrors.category !== undefined)}>
            {fieldErrors.category ?? "\u00a0"}
          </p>
        </div>

        <div>
          <label htmlFor="listing-condition" className={labelClass}>
            Condition
          </label>
          <select
            id="listing-condition"
            value={values.condition}
            onChange={(event) => update("condition", event.target.value as ListingCondition | "")}
            aria-invalid={fieldErrors.condition !== undefined}
            className={inputClass(fieldErrors.condition !== undefined)}
          >
            <option value="">Select a condition</option>
            {CONDITION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className={messageClass(fieldErrors.condition !== undefined)}>
            {fieldErrors.condition ?? "\u00a0"}
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="listing-price" className={labelClass}>
            Price (USD)
          </label>
          <input
            id="listing-price"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={values.price}
            onChange={(event) => update("price", event.target.value)}
            placeholder="99.99"
            aria-invalid={fieldErrors.price !== undefined}
            className={inputClass(fieldErrors.price !== undefined)}
          />
          <p className={messageClass(fieldErrors.price !== undefined)}>
            {fieldErrors.price ?? "Must be greater than 0."}
          </p>
        </div>

        <div>
          <label htmlFor="listing-location" className={labelClass}>
            Location
          </label>
          <input
            id="listing-location"
            type="text"
            value={values.location}
            onChange={(event) => update("location", event.target.value)}
            placeholder="e.g. Cebu City"
            aria-invalid={fieldErrors.location !== undefined}
            className={inputClass(fieldErrors.location !== undefined)}
          />
          <p className={messageClass(fieldErrors.location !== undefined)}>
            {fieldErrors.location ?? "2–200 characters."}
          </p>
        </div>
      </div>

      {/* Images */}
      <fieldset>
        <legend className={labelClass}>Images ({images.filter((image) => image.trim()).length}/{MAX_IMAGES})</legend>
        <p className="mb-3 text-xs text-zinc-400">
          Paste direct image URLs (http/https). The first image becomes the cover.
        </p>

        <div className="space-y-3">
          {images.map((image, index) => {
            const error = fieldErrors[`image${index}`];
            const trimmed = image.trim();
            return (
              <div key={index} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-start gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white">
                    {trimmed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={trimmed}
                        alt={`Preview of image ${index + 1}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[10px] text-zinc-400">
                        {index + 1}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <input
                      type="url"
                      value={image}
                      onChange={(event) => updateImage(index, event.target.value)}
                      placeholder="https://example.com/photo.jpg"
                      aria-label={`Image ${index + 1} URL`}
                      aria-invalid={error !== undefined}
                      className={inputClass(error !== undefined)}
                    />
                    {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImages((current) => current.filter((_, i) => i !== index));
                      setFieldErrors((current) => {
                        const next = { ...current };
                        delete next[`image${index}`];
                        return next;
                      });
                    }}
                    className="mt-1 shrink-0 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove image ${index + 1}`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {images.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => setImages((current) => [...current, ""])}
            className="mt-3 inline-flex h-9 items-center justify-center rounded-full border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            + Add image
          </button>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-5">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? mode === "create"
              ? "Creating…"
              : "Saving…"
            : mode === "create"
              ? "Create listing"
              : "Save changes"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="text-sm font-medium text-zinc-500 transition hover:text-zinc-700 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

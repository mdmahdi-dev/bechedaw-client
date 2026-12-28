"use client";

import Link from "next/link";
import { useState } from "react";
import type { Listing } from "@/lib/api";
import {
  categoryLabel,
  categoryVisuals,
  conditionLabel,
  formatDate,
  formatPrice,
} from "@/lib/browse";
import { ArrowRightIcon, ClockIcon, MapPinIcon } from "./icons";

type ListingDetailProps = {
  readonly listing: Listing;
};

/**
 * Full view for a single listing: photo gallery (with a category-gradient
 * placeholder when the seller uploaded no images), price, description,
 * and a fact list — all data comes straight from `GET /api/listings/:id`.
 */
export function ListingDetail({ listing }: ListingDetailProps) {
  const [activeImage, setActiveImage] = useState(0);
  const { icon: Icon, gradient } = categoryVisuals[listing.category];
  const hasPhotos = listing.images.length > 0;
  const photo = hasPhotos ? listing.images[activeImage] : undefined;
  const categoryHref = `/listings?category=${listing.category}`;

  const facts: readonly { readonly label: string; readonly value: string }[] = [
    { label: "Category", value: categoryLabel(listing.category) },
    { label: "Condition", value: conditionLabel(listing.condition) },
    { label: "Location", value: listing.location },
    { label: "Posted", value: formatDate(listing.createdAt) },
    { label: "Listing ID", value: listing.id },
  ];

  return (
    <div>
      {/* ---------- Breadcrumb ---------- */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-zinc-500">
        <Link href="/listings" className="transition hover:text-emerald-700">
          Listings
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={categoryHref} className="transition hover:text-emerald-700">
          {categoryLabel(listing.category)}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-[18ch] truncate text-zinc-900 sm:max-w-xs" aria-current="page">
          {listing.title}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* ---------- Gallery ---------- */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm">
            <div
              className={`relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br ${gradient}`}
            >
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- seller photos are absolute URLs from the API, unconfigured for next/image
                <img
                  src={photo}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Icon className="h-20 w-20 text-zinc-400" />
              )}
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur">
                {conditionLabel(listing.condition)}
              </span>
            </div>
          </div>

          {hasPhotos && listing.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {listing.images.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View photo ${index + 1} of ${listing.images.length}`}
                  aria-pressed={index === activeImage}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    index === activeImage
                      ? "border-emerald-600"
                      : "border-transparent hover:border-zinc-300"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- seller photos are absolute URLs from the API, unconfigured for next/image */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Info ---------- */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            <Link href={categoryHref} className="transition hover:text-emerald-700">
              {categoryLabel(listing.category)}
            </Link>
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900">
            {listing.title}
          </h1>
          <p className="mt-3 text-3xl font-semibold text-emerald-600">
            {formatPrice(listing.price)}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="h-4 w-4" />
              {listing.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-4 w-4" />
              <time
                dateTime={listing.createdAt}
                title={`Posted ${new Date(listing.createdAt).toUTCString()}`}
              >
                {formatDate(listing.createdAt)}
              </time>
            </span>
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-zinc-900">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-600">
              {listing.description}
            </p>
          </div>

          <dl className="mt-6 divide-y divide-zinc-100 rounded-2xl border border-zinc-200/80 bg-white px-5 shadow-sm">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <dt className="text-zinc-500">{fact.label}</dt>
                <dd
                  className={`text-right font-medium text-zinc-900 ${
                    fact.label === "Listing ID" ? "font-mono text-xs text-zinc-500" : ""
                  }`}
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/listings"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
            >
              <ArrowRightIcon className="h-4 w-4 rotate-180" />
              Back to listings
            </Link>
            <Link
              href={categoryHref}
              className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 bg-white px-6 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Browse more {categoryLabel(listing.category)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

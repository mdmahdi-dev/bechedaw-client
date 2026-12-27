import type { ComponentType } from "react";
import { CameraIcon, CheckIcon, MessageIcon, ShieldIcon } from "./icons";
import type { IconProps } from "./icons";

type Step = {
  readonly icon: ComponentType<IconProps>;
  readonly title: string;
  readonly description: string;
};

const steps: readonly Step[] = [
  {
    icon: CameraIcon,
    title: "Create your listing",
    description:
      "Snap a few photos, set your price, and publish in under two minutes. Listing locally is always free.",
  },
  {
    icon: MessageIcon,
    title: "Discover and connect",
    description:
      "Buyers search, filter, and message you directly. Agree on a fair price with no middlemen involved.",
  },
  {
    icon: ShieldIcon,
    title: "Meet and exchange safely",
    description:
      "Arrange a public meetup or opt into protected checkout. Verified profiles keep everyone accountable.",
  },
];

const trustPoints: readonly string[] = [
  "Verified community profiles",
  "Protected checkout options",
  "Report and block tools",
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Simple and secure
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            How Bechedaw works
          </h2>
          <p className="mt-3 text-zinc-500">
            Three easy steps from clutter to cash — or from wish list to doorstep.
          </p>
        </div>

        <div className="relative mt-14 grid gap-12 lg:grid-cols-3 lg:gap-8">
          <div
            className="pointer-events-none absolute left-[16%] right-[16%] top-8 hidden border-t-2 border-dashed border-emerald-200 lg:block"
            aria-hidden="true"
          />
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="relative flex flex-col items-center text-center">
                <div className="relative">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-sm">
                    <Icon className="h-7 w-7" />
                  </span>
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-4 border-white bg-emerald-600 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-zinc-900">{step.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-zinc-500">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        <ul className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-zinc-100 pt-8">
          {trustPoints.map((point) => (
            <li key={point} className="inline-flex items-center gap-2 text-sm text-zinc-600">
              <CheckIcon className="h-4 w-4 text-emerald-600" />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

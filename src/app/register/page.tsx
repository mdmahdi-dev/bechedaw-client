import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { ArrowRightIcon } from "@/components/icons";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Create account",
  description: "Join Bechedaw to buy and sell with your local community.",
};

export default function RegisterPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-100/80 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="absolute left-1/2 top-1/3 h-64 w-[32rem] -translate-x-1/2 rounded-full bg-emerald-50 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 transition hover:text-emerald-600"
        >
          <ArrowRightIcon className="h-4 w-4 rotate-180 transition group-hover:-translate-x-0.5" />
          Back to home
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xl shadow-zinc-900/5 sm:p-8">
            <div className="text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
                Create your account
              </h1>
              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Join the community and start buying or selling today.
              </p>
            </div>
            <AuthForm mode="register" />
          </div>
          <p className="mt-6 text-center text-sm text-zinc-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-600 transition hover:text-emerald-700"
            >
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

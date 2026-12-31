"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { clearAuthTokenCache, fetchMe } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardHomeForRole } from "@/lib/routes";

export type AuthMode = "register" | "login";

type FieldName = "name" | "email" | "password" | "confirmPassword";

type FieldErrors = Partial<Record<FieldName, string>>;

type AuthFormProps = {
  readonly mode: AuthMode;
};

type InputType = "text" | "email" | "password";

type TextFieldProps = {
  readonly id: FieldName;
  readonly label: string;
  readonly type: InputType;
  readonly value: string;
  readonly autoComplete: string;
  readonly placeholder?: string;
  readonly error?: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly trailing?: ReactNode;
  readonly onValueChange: (value: string) => void;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SpinnerIcon({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
        className="opacity-75"
      />
    </svg>
  );
}

function describeServerError(status: number, message: string | undefined): string {
  if (message && message.trim().length > 0) {
    return message;
  }
  if (status === 401) {
    return "Invalid email or password.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (status === 400) {
    return "Please check your details and try again.";
  }
  return "Something went wrong. Please try again.";
}

/**
 * Resolves where a freshly signed-in account should land.
 *
 * The destination is derived exclusively from the server-verified role on
 * `GET /api/users/me` — never from a form field, query parameter, or the
 * session payload the client happens to hold. If the verified role can't
 * be read, the public home is the safe fallback (no dashboard is guessed).
 */
async function resolvePostLoginDestination(): Promise<string> {
  try {
    const me = await fetchMe();
    return dashboardHomeForRole(me.role);
  } catch {
    return "/";
  }
}

function TextField({
  id,
  label,
  type,
  value,
  autoComplete,
  placeholder,
  error,
  hint,
  required,
  trailing,
  onValueChange,
}: TextFieldProps) {
  const messageId = `${id}-message`;
  const hasMessage = error !== undefined || hint !== undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          aria-invalid={error !== undefined ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          onChange={(event) => onValueChange(event.target.value)}
          className={`w-full rounded-xl border py-3 pl-4 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-zinc-50 ${
            trailing !== undefined ? "pr-16" : "pr-4"
          } ${
            error !== undefined
              ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
              : "border-zinc-200 focus:border-emerald-500 focus:ring-emerald-500/10"
          }`}
        />
        {trailing !== undefined && (
          <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div>
        )}
      </div>
      {hasMessage && (
        <p
          id={messageId}
          className={`mt-1.5 text-xs ${error !== undefined ? "font-medium text-red-600" : "text-zinc-400"}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: FieldName): void => {
    setFieldErrors((previous) => {
      if (previous[field] === undefined) {
        return previous;
      }
      const next: FieldErrors = { ...previous };
      delete next[field];
      return next;
    });
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};

    if (isRegister && name.trim().length < 2) {
      errors.name = "Please enter your full name.";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = "Email is required.";
    } else if (!emailPattern.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }

    if (isRegister) {
      if (!confirmPassword) {
        errors.confirmPassword = "Please confirm your password.";
      } else if (confirmPassword !== password) {
        errors.confirmPassword = "Passwords do not match.";
      }
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    // Prevent duplicate submissions while a request is in flight.
    if (isSubmitting) {
      return;
    }

    const errors = validate();
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Payload is built explicitly: no confirm password, no role, no extra fields.
      const result = isRegister
        ? await authClient.signUp.email({
            name: name.trim(),
            email: email.trim(),
            password,
          })
        : await authClient.signIn.email({
            email: email.trim(),
            password,
          });

      if (result.error) {
        setFormError(describeServerError(result.error.status, result.error.message));
        return;
      }

      clearAuthTokenCache();
      // Sign-in succeeded: ask the API for the verified role, then route
      // to that role's dashboard (buyer → /dashboard/user, seller →
      // /dashboard/seller, admin → /dashboard/admin).
      const destination = await resolvePostLoginDestination();
      router.push(destination);
      router.refresh();
    } catch {
      setFormError("Unable to reach the server. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((visible) => !visible)}
      className="rounded-md px-1.5 py-1 text-xs font-semibold text-zinc-500 transition hover:text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      aria-label={showPassword ? "Hide password" : "Show password"}
    >
      {showPassword ? "Hide" : "Show"}
    </button>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {isRegister && (
        <TextField
          id="name"
          label="Full name"
          type="text"
          value={name}
          autoComplete="name"
          placeholder="Jane Doe"
          required
          error={fieldErrors.name}
          onValueChange={(value) => {
            setName(value);
            clearFieldError("name");
          }}
        />
      )}

      <TextField
        id="email"
        label="Email"
        type="email"
        value={email}
        autoComplete="email"
        placeholder="you@example.com"
        required
        error={fieldErrors.email}
        onValueChange={(value) => {
          setEmail(value);
          clearFieldError("email");
        }}
      />

      <TextField
        id="password"
        label="Password"
        type={showPassword ? "text" : "password"}
        value={password}
        autoComplete={isRegister ? "new-password" : "current-password"}
        required
        error={fieldErrors.password}
        hint={isRegister ? "Use at least 8 characters." : undefined}
        trailing={passwordToggle}
        onValueChange={(value) => {
          setPassword(value);
          clearFieldError("password");
        }}
      />

      {isRegister && (
        <TextField
          id="confirmPassword"
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          autoComplete="new-password"
          required
          error={fieldErrors.confirmPassword}
          trailing={passwordToggle}
          onValueChange={(value) => {
            setConfirmPassword(value);
            clearFieldError("confirmPassword");
          }}
        />
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-600 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <SpinnerIcon className="h-4 w-4 animate-spin" />
            {isRegister ? "Creating account..." : "Signing in..."}
          </>
        ) : isRegister ? (
          "Create account"
        ) : (
          "Sign in"
        )}
      </button>

      {isRegister && (
        <p className="text-center text-xs leading-5 text-zinc-400">
          By creating an account, you agree to our{" "}
          <Link
            href="/terms"
            className="text-zinc-500 underline underline-offset-2 transition hover:text-emerald-600"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-zinc-500 underline underline-offset-2 transition hover:text-emerald-600"
          >
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </form>
  );
}

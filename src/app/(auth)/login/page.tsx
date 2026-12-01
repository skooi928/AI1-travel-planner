"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { DEMO_AUTH_ENABLED } from "@/lib/demo-auth";
import { useToast } from "@/components/ui/toast";
import { toApiError, type ApiError } from "@/services/api/client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ErrorNotice } from "@/components/ui/feedback";
import { GoogleButton, OrDivider, PasswordInput } from "@/components/auth/auth-bits";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { push } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn({ email: email.trim(), password });
      push({ title: "Signed in", tone: "success" });
      router.push("/");
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-ink">
        Sign in to AI1 Travel Planner
      </h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
        Your saved plans, bookmarks and budget history stay with your account.
      </p>

      {DEMO_AUTH_ENABLED && (
        <p
          role="status"
          className="mt-4 rounded-[8px] border border-brand-deep/20 bg-brand-wash px-3 py-2.5 text-[12.5px] leading-relaxed text-brand-ink"
        >
          Local demo sign-in is enabled. Enter any email and password; credentials are not checked
          or sent. Registration, Google sign-in, and API-backed data still need the backend.
        </p>
      )}

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {error && <ErrorNotice error={error} compact />}

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
        </Field>

        <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
          Sign in
        </Button>
      </form>

      {!DEMO_AUTH_ENABLED && (
        <>
          <div className="my-5">
            <OrDivider />
          </div>
          <GoogleButton label="Continue with Gmail" />
        </>
      )}

      <p className="mt-6 text-center text-[12.5px] text-ink-soft">
        New to AI1?{" "}
        <Link
          href="/register"
          className="font-medium text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
        >
          Create an account
        </Link>
      </p>

      <p className="num mt-8 border-t border-line pt-4 text-center text-[11px] leading-relaxed text-ink-mute">
        {DEMO_AUTH_ENABLED
          ? "Local demo session · no backend authentication"
          : "POST /api/auth/login · needs the FastAPI backend running"}
      </p>
    </div>
  );
}

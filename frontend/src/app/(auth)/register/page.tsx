"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import { toApiError, type ApiError } from "@/services/api/client";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ErrorNotice } from "@/components/ui/feedback";
import { GoogleButton, OrDivider, PasswordInput } from "@/components/auth/auth-bits";

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { push } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      setFieldError("Use at least 8 characters.");
      return;
    }
    setFieldError(null);
    setBusy(true);
    setError(null);
    try {
      await signUp({ full_name: fullName.trim(), email: email.trim(), password });
      push({
        title: "Account created",
        description: "Set your budget and dietary defaults next.",
        tone: "success",
      });
      router.push("/profile");
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-ink">
        Create your account
      </h1>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">
        Set a budget ceiling once — every itinerary after that is planned against it.
      </p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {error && <ErrorNotice error={error} compact />}

        <Field label="Full name" htmlFor="full_name">
          <Input
            id="full_name"
            autoComplete="name"
            required
            minLength={2}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Nurul Aisyah"
          />
        </Field>

        <Field label="Email" htmlFor="register_email">
          <Input
            id="register_email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </Field>

        <Field label="Password" htmlFor="register_password" error={fieldError} hint="8+ characters">
          <PasswordInput
            id="register_password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldError) setFieldError(null);
            }}
            placeholder="••••••••"
          />
        </Field>

        <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
          Create account
        </Button>
      </form>

      <div className="my-5">
        <OrDivider />
      </div>

      <GoogleButton label="Sign up with Gmail" />

      <p className="mt-6 text-center text-[13.5px] text-ink-soft">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
        >
          Sign in
        </Link>
      </p>

      <p className="num mt-8 border-t border-line pt-4 text-center text-[12px] leading-relaxed text-ink-mute">
        POST /api/auth/register · needs the FastAPI backend running
      </p>
    </div>
  );
}

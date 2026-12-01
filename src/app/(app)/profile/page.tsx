"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, PlugZap, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { userApi } from "@/services/api/userApi";
import { API_BASE_URL, toApiError, type ApiError } from "@/services/api/client";
import type { DietaryRestriction, TravelPace } from "@/types/travel";
import { PageBody, PageHeader } from "@/components/layout/page-header";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";

const diets: DietaryRestriction[] = ["None", "Halal", "Vegetarian", "Vegan", "No Pork/Lard"];
const paces: TravelPace[] = ["Relaxed", "Moderate", "Packed"];
const itineraryTypes = [
  "Cultural & Heritage",
  "Food & Culinary",
  "Nature & Adventure",
  "Hidden Gems Focus",
  "Budget-Friendly",
];

export default function ProfilePage() {
  const router = useRouter();
  const { token, profile, booting, refreshProfile, setProfile, signOut } = useAuth();
  const { push } = useToast();

  const [fullName, setFullName] = useState("");
  const [diet, setDiet] = useState<DietaryRestriction>("None");
  const [pace, setPace] = useState<TravelPace>("Moderate");
  const [itineraryType, setItineraryType] = useState(itineraryTypes[0]);
  const [budget, setBudget] = useState("");
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setDiet(profile.preferences.dietary_restriction);
    setPace(profile.preferences.travel_pace);
    setItineraryType(profile.preferences.preferred_itinerary_type || itineraryTypes[0]);
    setBudget(String(profile.preferences.default_budget ?? ""));
    setEmailAlerts(profile.preferences.safety_email_alerts ?? false);
  }, [profile]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await userApi.updatePreferences({
        full_name: fullName.trim(),
        preferences: {
          dietary_restriction: diet,
          travel_pace: pace,
          preferred_itinerary_type: itineraryType,
          default_budget: Number(budget) || 0,
          safety_email_alerts: emailAlerts,
        },
      });
      setProfile(updated);
      push({ title: "Preferences saved", description: "New plans use these defaults.", tone: "success" });
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSaving(false);
    }
  };

  if (booting) {
    return (
      <PageBody>
        <Skeleton className="h-7 w-52" />
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Skeleton className="h-80 rounded-[14px]" />
          <Skeleton className="h-52 rounded-[14px]" />
        </div>
      </PageBody>
    );
  }

  if (!token) {
    return (
      <PageBody>
        <PageHeader
          title="Profile & preferences"
          description="Dietary rule, travel pace, itinerary style and a default budget ceiling — reused on every prompt."
        />
        <div className="mt-5">
          <EmptyState
            title="Sign in to set your defaults"
            description="Preferences are stored per account so every device plans against the same constraints."
            icon={<UserRound className="size-[18px]" aria-hidden />}
            action={
              <div className="flex items-center gap-2">
                <Link href="/login" className={buttonStyles("primary", "md")}>
                  Sign in
                </Link>
                <Link href="/register" className={buttonStyles("secondary", "md")}>
                  Create account
                </Link>
              </div>
            }
          />
        </div>
      </PageBody>
    );
  }

  return (
    <PageBody>
      <PageHeader
        title="Profile & preferences"
        description="These defaults are attached to every generation request, so the solver starts from the right constraints."
        meta={
          profile && (
            <>
              <Badge tone="brand">{profile.role}</Badge>
              <span className="num">{profile.email}</span>
              {profile.user_id && <span className="num text-ink-mute">id {profile.user_id.slice(0, 8)}</span>}
            </>
          )
        }
        actions={
          <Button
            variant="secondary"
            size="md"
            icon={<LogOut className="size-4" aria-hidden />}
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            Sign out
          </Button>
        }
      />

      {!profile ? (
        <div className="mt-5">
          <ErrorNotice
            error={toApiError(new Error("Profile unavailable from the users API."))}
            title="Profile could not be loaded"
            onRetry={refreshProfile}
          />
        </div>
      ) : (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <form onSubmit={save} className="panel overflow-hidden">
            <div className="border-b border-line px-4 py-3.5">
              <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-ink">
                Travel preferences
              </h2>
              <p className="mt-0.5 text-[11.5px] text-ink-mute">
                Used to filter F&amp;B candidates and to set the default ceiling.
              </p>
            </div>

            <div className="grid gap-4 px-4 py-4 sm:grid-cols-2">
              {error && (
                <div className="sm:col-span-2">
                  <ErrorNotice error={error} compact />
                </div>
              )}

              <Field label="Full name" htmlFor="profile-name" className="sm:col-span-2">
                <Input
                  id="profile-name"
                  value={fullName}
                  required
                  onChange={(event) => setFullName(event.target.value)}
                />
              </Field>

              <Field label="Email" htmlFor="profile-email" hint="read-only">
                <Input id="profile-email" value={profile.email} readOnly disabled />
              </Field>

              <Field label="Default trip budget" htmlFor="profile-budget" hint="MYR">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-mute">
                    RM
                  </span>
                  <Input
                    id="profile-budget"
                    inputMode="numeric"
                    className="num pl-9"
                    value={budget}
                    onChange={(event) => setBudget(event.target.value.replace(/[^\d]/g, ""))}
                  />
                </div>
              </Field>

              <Field label="Dietary restriction" htmlFor="profile-diet">
                <Select
                  id="profile-diet"
                  value={diet}
                  onChange={(event) => setDiet(event.target.value as DietaryRestriction)}
                >
                  {diets.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Travel pace" htmlFor="profile-pace">
                <Select
                  id="profile-pace"
                  value={pace}
                  onChange={(event) => setPace(event.target.value as TravelPace)}
                >
                  {paces.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Preferred itinerary type" htmlFor="profile-type" className="sm:col-span-2">
                <Select
                  id="profile-type"
                  value={itineraryType}
                  onChange={(event) => setItineraryType(event.target.value)}
                >
                  {itineraryTypes.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="sm:col-span-2 rounded-[10px] border border-line bg-paper px-3.5 py-3">
                <Switch
                  checked={emailAlerts}
                  onChange={setEmailAlerts}
                  label="Email me urgent safety alerts"
                  description="Sent when a closure, severe weather or traffic advisory affects an active trip."
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-paper/50 px-4 py-3">
              <p className="num text-[10.5px] text-ink-mute">PUT /api/users/preferences</p>
              <Button type="submit" loading={saving}>
                Save preferences
              </Button>
            </div>
          </form>

          <aside className="flex flex-col gap-3">
            <div className="card px-4 py-3.5">
              <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">Account</h2>
              <dl className="mt-2.5 flex flex-col gap-2 text-[12px]">
                {[
                  ["Name", profile.full_name],
                  ["Email", profile.email],
                  ["Role", profile.role],
                  ["Default budget", profile.preferences.default_budget ? `RM ${profile.preferences.default_budget}` : "Not set"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-ink-mute">{label}</dt>
                    <dd className="truncate text-right font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="card px-4 py-3.5">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.01em] text-ink">
                <PlugZap className="size-3.5 text-ink-mute" aria-hidden />
                Backend
              </h2>
              <p className="num mt-1.5 break-all text-[11.5px] leading-relaxed text-ink-soft">
                {API_BASE_URL}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-mute">
                Change it with <span className="num">NEXT_PUBLIC_API_BASE_URL</span>. No mock data is
                seeded in this build.
              </p>
              <Link href="/discover" className={buttonStyles("secondary", "sm", "mt-3 w-full")}>
                Test the discovery API
              </Link>
            </div>
          </aside>
        </div>
      )}
    </PageBody>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  CloudRain,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_DESTINATION, DESTINATIONS, destinationLabel } from "@/lib/destinations";
import { shortDate } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@/hooks/useApi";
import { safetyApi } from "@/services/api/safetyApi";
import { userApi } from "@/services/api/userApi";
import { toApiError } from "@/services/api/client";
import type { AlertSeverity, AlertType, SafetyAlert } from "@/types/travel";
import { PageBody, PageHeader, SectionHeading } from "@/components/layout/page-header";
import { Button, buttonStyles } from "@/components/ui/button";
import { Checkbox, Select, Switch } from "@/components/ui/form";
import { Badge, SeverityBadge } from "@/components/ui/badge";
import { Callout, EmptyState, ErrorNotice, Skeleton, SkeletonText } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";

const typeIcon: Record<AlertType, typeof CloudRain> = {
  Weather: CloudRain,
  Advisory: ShieldAlert,
  Closure: TriangleAlert,
  Traffic: Waves,
};

const severityRank: Record<AlertSeverity, number> = {
  Critical: 0,
  High: 1,
  Moderate: 2,
  Low: 3,
};

export default function SafetyPage() {
  const { token, profile, setProfile } = useAuth();
  const { push } = useToast();

  const [destination, setDestination] = useState<string>(DEFAULT_DESTINATION);
  const [tripId, setTripId] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [savingAlerts, setSavingAlerts] = useState(false);

  const history = useQuery((signal) => userApi.getItineraryHistory(signal), [token], {
    enabled: Boolean(token),
  });

  const trips = useMemo(() => history.data?.items ?? [], [history.data]);

  useEffect(() => {
    if (!tripId && trips.length > 0) setTripId(trips[0].itinerary_id);
  }, [trips, tripId]);

  const report = useQuery(
    (signal) => safetyApi.getPrecautionReport(destination, signal),
    [destination],
  );

  const advisories = useQuery(
    (signal) => safetyApi.getActiveAdvisories(tripId, signal),
    [tripId],
    { enabled: Boolean(tripId) },
  );

  const sortedAdvisories = useMemo(
    () =>
      (advisories.data?.items ?? [])
        .slice()
        .sort((a, b) => severityRank[a.severity_level] - severityRank[b.severity_level]),
    [advisories.data],
  );

  const emailAlerts = profile?.preferences.safety_email_alerts ?? false;

  const toggleEmailAlerts = async (next: boolean) => {
    if (!profile) {
      push({ title: "Sign in to enable safety emails", tone: "info" });
      return;
    }
    setSavingAlerts(true);
    const previous = profile;
    setProfile({
      ...profile,
      preferences: { ...profile.preferences, safety_email_alerts: next },
    });
    try {
      const updated = await userApi.updatePreferences({
        preferences: { safety_email_alerts: next },
      });
      setProfile(updated);
      push({
        title: next ? "Urgent alerts on" : "Urgent alerts off",
        description: next
          ? "Weather and closure warnings for active trips go to your email."
          : "You will only see alerts in the app.",
        tone: "success",
      });
    } catch (error) {
      setProfile(previous);
      push({ title: "Preference not saved", description: toApiError(error).reason, tone: "error" });
    } finally {
      setSavingAlerts(false);
    }
  };

  return (
    <PageBody>
      <PageHeader
        title="Safety & precaution centre"
        description="Historical hazard briefings for the destination, live advisories for the trip, and a deliberate acknowledgement before you lock a plan."
        actions={
          <label className="flex items-center gap-2 text-[13px] text-ink-mute">
            Destination
            <Select
              aria-label="Destination for precaution report"
              value={destination}
              onChange={(event) => {
                setDestination(event.target.value);
                setAcknowledged(false);
              }}
              className="w-[11rem]"
            >
              {DESTINATIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
        }
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)]">
        <section className="panel overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5">
            <div>
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                Pre-trip precaution report
              </h2>
              <p className="mt-0.5 text-[12.5px] text-ink-mute">
                {destinationLabel(destination)} · compiled from historical advisories
              </p>
            </div>
            {report.data && (
              <div className="flex items-center gap-2">
                <SeverityBadge severity={report.data.risk_level} />
                <span className="num text-[12px] text-ink-mute">
                  {shortDate(report.data.last_updated)}
                </span>
              </div>
            )}
          </div>

          <div className="px-4 py-4">
            {report.loading ? (
              <div className="flex flex-col gap-4" aria-busy>
                <SkeletonText lines={3} />
                <Skeleton className="h-16 rounded-[10px]" />
                <Skeleton className="h-16 rounded-[10px]" />
              </div>
            ) : report.error ? (
              <ErrorNotice
                error={report.error}
                title={
                  report.error.isUnreachable
                    ? "No precaution report — the safety API is offline"
                    : undefined
                }
                onRetry={report.refetch}
              />
            ) : (
              <>
                <p className="max-w-[68ch] text-[14px] leading-relaxed text-ink-soft">
                  {report.data?.summary}
                </p>

                <ul className="mt-4 flex flex-col">
                  {(report.data?.hazards ?? []).map((hazard) => (
                    <li key={hazard.hazard_id} className="border-t border-line py-3 first:border-t-0 first:pt-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral">{hazard.category}</Badge>
                        {hazard.historical_frequency && (
                          <span className="num flex items-center gap-1 text-[12px] text-ink-mute">
                            <CalendarClock className="size-3" aria-hidden />
                            {hazard.historical_frequency}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-ink">
                        {hazard.description}
                      </p>
                      <p className="mt-1.5 rounded-[8px] border border-brand-wash-deep bg-brand-wash/60 px-2.5 py-1.5 text-[12.5px] leading-relaxed text-brand-ink">
                        <span className="font-semibold">Precaution · </span>
                        {hazard.precaution}
                      </p>
                      {hazard.source_url && (
                        <a
                          href={hazard.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
                        >
                          Source
                          <ExternalLink className="size-3" aria-hidden />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="mt-4 rounded-[12px] border border-line bg-paper px-3.5 py-3">
                  <Checkbox
                    checked={acknowledged}
                    onChange={(event) => setAcknowledged(event.target.checked)}
                    label="I have read these precautions and understand the risks"
                    description="Recorded with the trip before you finalise it. Weather conditions can still change."
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                    <p className="num text-[11.5px] text-ink-mute">
                      GET /api/safety/precaution-report/{destination}
                    </p>
                    {acknowledged ? (
                      <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ok">
                        <CheckCircle2 className="size-3.5" aria-hidden />
                        Acknowledged for this session
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled
                        title="Acknowledge the precautions first"
                      >
                        Finalise trip
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <aside className="flex flex-col gap-3">
          <div className="panel overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3.5">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                  Live advisories
                </h2>
                <p className="mt-0.5 text-[12.5px] text-ink-mute">Scoped to one trip</p>
              </div>
              <Select
                aria-label="Trip for advisories"
                value={tripId}
                onChange={(event) => setTripId(event.target.value)}
                className="h-8 w-full text-[12.5px] sm:w-[11rem]"
                disabled={trips.length === 0}
              >
                {trips.length === 0 ? (
                  <option value="">No trips yet</option>
                ) : (
                  trips.map((item) => (
                    <option key={item.itinerary_id} value={item.itinerary_id}>
                      {item.title}
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="px-4 py-3.5">
              {!tripId ? (
                <EmptyState
                  compact
                  title="No trip selected"
                  description="Advisories are issued per trip. Generate an itinerary, then pick it here."
                  icon={<ShieldAlert className="size-[18px]" aria-hidden />}
                  action={
                    <Link href="/planner" className={buttonStyles("secondary", "sm")}>
                      Plan a trip
                    </Link>
                  }
                />
              ) : advisories.loading ? (
                <div className="flex flex-col gap-2" aria-busy>
                  <Skeleton className="h-20 rounded-[10px]" />
                  <Skeleton className="h-20 rounded-[10px]" />
                </div>
              ) : advisories.error ? (
                <ErrorNotice error={advisories.error} onRetry={advisories.refetch} compact />
              ) : sortedAdvisories.length === 0 ? (
                <EmptyState
                  compact
                  title="No active advisories"
                  description="Nothing flagged for this trip right now. Re-check 48 hours before departure."
                  icon={<ShieldCheck className="size-[18px]" aria-hidden />}
                />
              ) : (
                <ul className="flex flex-col gap-2">
                  {sortedAdvisories.map((alert: SafetyAlert) => {
                    const Icon = typeIcon[alert.alert_type] ?? ShieldAlert;
                    const critical = alert.severity_level === "Critical";
                    return (
                      <li
                        key={alert.alert_id}
                        className={cn(
                          "rounded-[10px] border px-3 py-2.5",
                          critical
                            ? "border-danger/30 bg-danger-wash"
                            : "border-line bg-surface",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="neutral" icon={<Icon className="size-3" aria-hidden />}>
                            {alert.alert_type}
                          </Badge>
                          <SeverityBadge severity={alert.severity_level} />
                          <span className="num ml-auto text-[11.5px] text-ink-mute">
                            {shortDate(alert.detected_at)}
                          </span>
                        </div>
                        <p className={cn("mt-1.5 text-[13.5px] font-semibold leading-snug", critical ? "text-danger" : "text-ink")}>
                          {alert.title}
                        </p>
                        <p className={cn("mt-0.5 text-[12.5px] leading-relaxed", critical ? "text-danger/90" : "text-ink-soft")}>
                          {alert.precaution_summary}
                        </p>
                        <a
                          href={alert.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-brand-deep underline decoration-brand-deep/30 underline-offset-2"
                        >
                          Official source
                          <ExternalLink className="size-2.5" aria-hidden />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="card px-4 py-3.5">
            <SectionHeading
              title="Urgent email alerts"
              description="Closure, weather and traffic warnings for active trips."
            />
            <div className="mt-3">
              <Switch
                checked={emailAlerts}
                onChange={toggleEmailAlerts}
                disabled={savingAlerts || !profile}
                label="Send urgent alerts by email"
                description={emailAlerts ? `Sending to ${profile?.email ?? "your account email"}` : "Off — in-app only"}
              />
            </div>
            {!profile && (
              <p className="mt-2 text-[12.5px] text-ink-mute">
                <Link href="/login" className="font-medium text-brand-deep hover:underline">
                  Sign in
                </Link>{" "}
                to turn on email alerts.
              </p>
            )}
          </div>

          <Callout tone="info" title="How these are produced">
            Precaution reports are RAG summaries over historical hazard advisories. Live advisories
            combine weather feeds, venue closure notices and traffic incidents, and are attached to
            affected itinerary items.
          </Callout>
        </aside>
      </div>
    </PageBody>
  );
}

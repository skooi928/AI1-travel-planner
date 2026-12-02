"use client";

import { useState } from "react";
import { Check, Copy, Users, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { itineraryApi } from "@/services/api/itineraryApi";
import { toApiError } from "@/services/api/client";
import type { ShareLink } from "@/types/travel";
import type { Collaborator } from "@/hooks/useItinerarySocket";
import { Modal } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ErrorNotice } from "@/components/ui/feedback";

export function ShareItineraryModal({
  open,
  onClose,
  itineraryId,
  isConnected,
  collaborators,
  onCopied,
}: {
  open: boolean;
  onClose: () => void;
  itineraryId: string;
  isConnected: boolean;
  collaborators: Collaborator[];
  onCopied?: (message: string) => void;
}) {
  const [permission, setPermission] = useState<"VIEW" | "EDIT">("VIEW");
  const [link, setLink] = useState<ShareLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReturnType<typeof toApiError> | null>(null);
  const [copied, setCopied] = useState(false);

  const createLink = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await itineraryApi.createShareLink(itineraryId, permission);
      setLink(response);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.share_url);
      setCopied(true);
      onCopied?.("Invite link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onCopied?.("Copy failed — select the link and copy it manually");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share & collaborate"
      description={`Itinerary ${itineraryId}`}
      size="md"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span
            className={cn(
              "flex items-center gap-1.5 text-[12.5px]",
              isConnected ? "text-ok" : "text-ink-mute",
            )}
          >
            {isConnected ? <Wifi className="size-3.5" aria-hidden /> : <WifiOff className="size-3.5" aria-hidden />}
            {isConnected ? "Live channel connected" : "Live channel offline"}
          </span>
          <Button size="sm" loading={busy} onClick={createLink}>
            {link ? "Regenerate link" : "Create invite link"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Anyone with the link can" htmlFor="share-permission">
          <div className="grid grid-cols-2 gap-1.5" id="share-permission">
            {(["VIEW", "EDIT"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={permission === option}
                onClick={() => setPermission(option)}
                className={cn(
                  "rounded-[10px] border px-3 py-2.5 text-left transition-colors",
                  permission === option
                    ? "border-brand-deep bg-brand-wash"
                    : "border-line-strong bg-surface hover:border-ink-mute/40",
                )}
              >
                <span className={cn("block text-[13.5px] font-semibold", permission === option ? "text-brand-ink" : "text-ink")}>
                  {option === "VIEW" ? "View only" : "Can edit"}
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-mute">
                  {option === "VIEW"
                    ? "Read the plan, map and costs"
                    : "Reorder, swap and reschedule stops"}
                </span>
              </button>
            ))}
          </div>
        </Field>

        {error && <ErrorNotice error={error} compact />}

        {link && (
          <div className="rounded-[10px] border border-line bg-paper p-3">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-mute">
              Invite link
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <Input readOnly value={link.share_url} className="num bg-surface text-[13px]" />
              <Button
                size="md"
                variant="secondary"
                onClick={copy}
                icon={copied ? <Check className="size-3.5 text-ok" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                className="shrink-0"
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            {link.expires_at && (
              <p className="mt-1.5 text-[12px] text-ink-mute">
                Expires {new Date(link.expires_at).toLocaleString("en-MY")}
              </p>
            )}
          </div>
        )}

        <div className="rounded-[10px] border border-line px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
            <Users className="size-3.5 text-ink-mute" aria-hidden />
            In this session
            {collaborators.length > 0 && (
              <span className="num rounded-[3px] bg-surface-sunk px-1.5 text-[11.5px] text-ink-soft">
                {collaborators.length}
              </span>
            )}
          </p>
          {collaborators.length === 0 ? (
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-mute">
              No one else is connected. Presence appears here once the WebSocket channel at{" "}
              <span className="num">/ws/itineraries/{itineraryId}</span> is live.
            </p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {collaborators.map((collaborator) => (
                <li
                  key={collaborator.connection_id}
                  className="flex items-center gap-1.5 rounded-full border border-line py-0.5 pl-0.5 pr-2 text-[12.5px] text-ink-soft"
                >
                  <span
                    aria-hidden
                    className="size-4 rounded-full"
                    style={{ backgroundColor: collaborator.color ?? "var(--color-brand)" }}
                  />
                  {collaborator.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

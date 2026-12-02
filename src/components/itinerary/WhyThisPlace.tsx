"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

function citationHref(citation: string) {
  return /^https?:\/\//i.test(citation) ? citation : null;
}

function citationLabel(citation: string) {
  const href = citationHref(citation);
  if (!href) return citation;
  try {
    const url = new URL(href);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname}`;
  } catch {
    return citation;
  }
}

export function WhyThisPlace({
  explanation,
  citations,
  defaultOpen = false,
}: {
  explanation: string;
  citations: string[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[7px] px-1.5 py-1 text-[12.5px] font-medium transition-colors",
          open ? "bg-brand-wash text-brand-ink" : "text-brand-deep hover:bg-brand-wash",
        )}
      >
        <Sparkles className="size-3.5" aria-hidden />
        Why this place?
        <ChevronDown
          className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <div
          className="mt-2 rounded-[10px] border border-brand-wash-deep bg-brand-wash/50 px-3 py-2.5"
          style={{ animation: "rise-in 180ms cubic-bezier(0.16,1,0.3,1) both" }}
        >
          <p className="text-[13.5px] leading-relaxed text-brand-ink">{explanation}</p>
          {citations.length > 0 && (
            <div className="mt-2.5 border-t border-brand-wash-deep pt-2">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-brand-deep/70">
                Sources
              </p>
              <ol className="mt-1.5 flex flex-col gap-1">
                {citations.map((citation, index) => {
                  const href = citationHref(citation);
                  return (
                    <li key={`${citation}-${index}`} className="flex items-start gap-1.5 text-[12.5px] leading-snug">
                      <span className="num mt-[1px] shrink-0 text-brand-deep/60">{index + 1}.</span>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 items-center gap-1 text-brand-deep underline decoration-brand-deep/30 underline-offset-2 hover:decoration-brand-deep"
                        >
                          <span className="truncate">{citationLabel(citation)}</span>
                          <ExternalLink className="size-3 shrink-0" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-brand-ink/80">{citation}</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

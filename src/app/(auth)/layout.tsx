import type { ReactNode } from "react";
import Link from "next/link";
import { Route as RouteIcon } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-forest-deep p-10 lg:flex xl:p-14">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(80% 60% at 8% 4%, #26377a 0%, #00105b 46%, #000a3c 100%)",
          }}
        />
        <div aria-hidden className="tile-field absolute inset-0 opacity-70" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-8 border-t border-mint/15 tile-field" />
        <svg
          aria-hidden
          viewBox="0 0 600 800"
          className="absolute inset-0 size-full"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M-40 210C90 170 150 300 260 280s150-150 280-120 110 200 40 300-200 60-300 140-180 190-330 160"
            stroke="#C9B5E0"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
          <path
            d="M-40 210C90 170 150 300 260 280s150-150 280-120 110 200 40 300-200 60-300 140-180 190-330 160"
            stroke="#C9B5E0"
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeDasharray="2 10"
            strokeLinecap="round"
          />
          {[
            [110, 245],
            [300, 285],
            [520, 430],
            [420, 650],
          ].map(([cx, cy], index) => (
            <g key={index}>
              <circle cx={cx} cy={cy} r="14" fill="#000A3C" stroke="#C9B5E0" strokeOpacity="0.55" />
              <circle cx={cx} cy={cy} r="3.5" fill="#C9B5E0" fillOpacity="0.9" />
            </g>
          ))}
          {[0, 1, 2].map((ring) => (
            <circle
              key={ring}
              cx="480"
              cy="150"
              r={60 + ring * 46}
              stroke="#C9B5E0"
              strokeOpacity="0.08"
            />
          ))}
        </svg>

        <Link href="/" className="relative flex items-center gap-2.5" aria-label="AI1 Travel Planner home">
          <span className="flex size-[30px] items-center justify-center rounded-[6px] bg-mint">
            <RouteIcon className="size-4 text-forest-deep" aria-hidden />
          </span>
          <span className="display text-[23px] uppercase leading-none tracking-[0.03em] text-white">
            AI1 <span className="text-mint/70">Travel Planner</span>
          </span>
        </Link>

        <div className="relative max-w-[34ch]">
          <h1 className="display text-[46px] uppercase leading-[0.96] tracking-[-0.005em] text-white xl:text-[58px]">
            Every stop has to earn its place.
          </h1>
          <p className="mt-4 max-w-[36ch] text-[13.5px] leading-relaxed text-accent-300">
            AI1 plans against the constraints you actually have: a hard budget in ringgit, the
            hours a place is open, the time between stops, and the weather that week.
          </p>
          <ul className="mt-7 flex flex-col gap-3">
            {[
              "Hard budget ceilings, not estimates",
              "Hidden gems ranked above the tourist trail",
              "A cited reason for every scheduled stop",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[12.5px] leading-snug text-accent-200">
                <span aria-hidden className="mt-[6px] size-1.5 shrink-0 rounded-full bg-gem" />
                {line}
              </li>
            ))}
          </ul>
        </div>

                  <p className="num relative text-[11px] text-secondary-300">
            Frontend preview · backend at NEXT_PUBLIC_API_BASE_URL
          </p>
      </aside>

      <div className="flex min-h-dvh flex-col bg-paper">
        <div className="flex h-[58px] items-center border-b border-line bg-surface px-5 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5" aria-label="AI1 Travel Planner home">
            <span className="flex size-[30px] items-center justify-center rounded-[6px] bg-brand-deep">
              <RouteIcon className="size-4 text-mint" aria-hidden />
            </span>
            <span className="display text-[21px] uppercase leading-none tracking-[0.03em] text-ink">
              AI1 <span className="text-ink-soft">Travel Planner</span>
            </span>
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 py-10 sm:items-center sm:py-12">
          <div className="w-full max-w-[392px]">{children}</div>
        </div>
      </div>
    </div>
  );
}

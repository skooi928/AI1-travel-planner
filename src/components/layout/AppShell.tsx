"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  Menu,
  Route,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { API_BASE_URL } from "@/services/api/client";
import { buttonStyles } from "@/components/ui/button";

const primaryNav = [
  { href: "/", label: "Home", icon: Sparkles },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/planner", label: "Itinerary", icon: Route },
  { href: "/budget", label: "Budget", icon: Wallet },
  { href: "/safety", label: "Safety", icon: ShieldCheck },
];

const secondaryNav = [
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}



function Wordmark() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-[6px] pr-1"
      aria-label="AI1 Travel Planner — home"
    >
      <span className="flex size-[30px] items-center justify-center rounded-[6px] bg-brand-deep">
        <Route className="size-4 text-mint" aria-hidden />
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="display text-[25px] uppercase leading-none text-ink">AI1</span>
        <span className="inline whitespace-nowrap rounded-[3px] border border-line-strong px-1 py-[2px] text-[10px] font-semibold uppercase leading-none tracking-[0.12em] text-ink-soft md:hidden lg:inline">
          Travel Planner
        </span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { profile, booting } = useAuth();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-[58px] w-full max-w-[1360px] items-center gap-5 px-4 sm:px-6">
          <Wordmark />

          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 md:flex">
            {primaryNav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-[30px] items-center rounded-[5px] px-2.5 text-[14px] font-medium transition-colors duration-150",
                    active
                      ? "bg-brand-deep text-white"
                      : "text-ink-soft hover:bg-brand-wash hover:text-brand-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <nav aria-label="Account" className="hidden items-center gap-0.5 md:flex">
              {secondaryNav.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center gap-1.5 rounded-[5px] px-2 text-[13.5px] font-medium transition-colors duration-150",
                      active
                        ? "bg-brand-wash text-brand-ink"
                        : "text-ink-soft hover:bg-brand-wash/60 hover:text-ink",
                    )}
                  >
                    <Icon className="size-[15px]" aria-hidden />
                    <span className="hidden lg:inline">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <span aria-hidden className="mx-1.5 hidden h-5 w-px bg-line md:block" />

            {booting ? (
              <span className="skel hidden h-8 w-24 rounded-[4px] md:block" />
            ) : profile ? (
              <Link
                href="/profile"
                className="hidden items-center gap-2 rounded-[5px] border border-line-strong py-1 pl-1 pr-2.5 transition-colors hover:border-forest/40 md:flex"
              >
                <span className="num flex size-6 items-center justify-center rounded-[3px] bg-brand-deep text-[11px] font-semibold text-mint">
                  {initials(profile.full_name)}
                </span>
                <span className="max-w-[7.5rem] truncate text-[13.5px] font-medium text-ink">
                  {profile.full_name}
                </span>
              </Link>
            ) : (
              <span className="hidden md:block">
                <Link href="/login" className={buttonStyles("secondary", "sm")}>
                  Sign in
                </Link>
              </span>
            )}

            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="ml-1 flex size-9 items-center justify-center rounded-[6px] border border-line-strong text-ink-soft transition-colors hover:bg-brand-wash md:hidden"
            >
              {menuOpen ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-line bg-surface px-4 pb-4 pt-2 md:hidden">
            <nav aria-label="Mobile" className="flex flex-col">
              {[...primaryNav, ...secondaryNav].map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[6px] px-2.5 py-2.5 text-[15px] font-medium",
                      active ? "bg-brand-deep text-white" : "text-ink-soft",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            {!profile && (
              <Link href="/login" className={buttonStyles("primary", "md", "mt-3 w-full")}>
                Sign in
              </Link>
            )}
            <p className="num mt-3 border-t border-line pt-3 text-[12px] text-ink-mute">
              API · {API_BASE_URL.replace(/^https?:\/\//, "")}
            </p>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-12 bg-forest-deep">
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-3 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="display text-[22px] uppercase leading-none tracking-[0.04em] text-mint">
              AI1 Travel Planner
            </p>
            <p className="mt-1.5 max-w-[52ch] text-[12.5px] leading-relaxed text-accent-300/80">
              All-in-one planner for Malaysia · constraint-solved itineraries in ringgit ·
              frontend build, backend not connected
            </p>
          </div>
          <p className="num flex items-center gap-1.5 text-[12px] text-accent-300/80">
            <span aria-hidden className="size-1.5 rounded-full bg-gem" />
            API {API_BASE_URL.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </footer>
    </div>
  );
}

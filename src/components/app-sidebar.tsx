"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FolderKanban,
  LayoutDashboard,
  LineChart,
  MessagesSquare,
  Settings,
} from "lucide-react";
import { AGENTS } from "@/lib/agents";
import { cn } from "@/lib/utils";
import { AgentShape } from "./agent-mark";
import { ThemeToggle } from "./theme";

export const NAV = [
  { href: "/", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/agent-room", label: "Agent Room", Icon: MessagesSquare },
  { href: "/projects", label: "Projects", Icon: FolderKanban },
  { href: "/knowledge", label: "Knowledge", Icon: BookOpen },
  { href: "/intelligence", label: "Intelligence", Icon: LineChart },
  { href: "/settings", label: "Settings", Icon: Settings },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

/** The logo: the five agent shapes, overlapping. */
function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Business OS home">
      <span className="relative flex h-6 w-[58px]">
        {AGENTS.map((a, i) => (
          <AgentShape key={a.id} agent={a.id} className="absolute size-6" style={{ left: i * 8.5 }} />
        ))}
      </span>
      <span className="text-[15px] font-semibold tracking-tight">Business OS</span>
    </Link>
  );
}

/** Left-hand navigation on desktop; a compact top bar on small screens. */
export function AppSidebar() {
  const isActive = useIsActive();

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col px-4 py-7 md:flex">
        <div className="px-3">
          <Logo />
        </div>
        <nav className="mt-12 flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center gap-3.5 rounded-full px-4 text-[15px] transition-colors",
                  active
                    ? "bg-surface-strong font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-surface hover:text-foreground",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-3">
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Logo />
          <ThemeToggle />
        </div>
        <nav className="flex gap-1.5 overflow-x-auto px-4 pb-3" aria-label="Main">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-[13px]",
                isActive(href) ? "bg-surface-strong font-semibold text-foreground" : "bg-surface text-muted-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

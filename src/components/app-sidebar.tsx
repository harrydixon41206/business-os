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
import { cn } from "@/lib/utils";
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

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="inline-flex size-7 items-center justify-center rounded-md bg-foreground font-serif text-sm text-background">
        B
      </span>
      <span className="text-[15px] font-medium tracking-tight">Business OS</span>
    </Link>
  );
}

/** Left-hand navigation on desktop; a compact top bar on small screens. */
export function AppSidebar() {
  const isActive = useIsActive();

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border px-4 py-6 md:flex">
        <div className="px-2">
          <Wordmark />
        </div>
        <nav className="mt-10 flex flex-col gap-0.5" aria-label="Main">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors",
                isActive(href)
                  ? "bg-surface-muted font-medium text-foreground"
                  : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center justify-between px-2">
          <span className="text-xs text-subtle-foreground">Prototype</span>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile */}
      <div className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Wordmark />
          <ThemeToggle />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Main">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "shrink-0 rounded-md px-2.5 py-1.5 text-[13px]",
                isActive(href) ? "bg-surface-muted font-medium text-foreground" : "text-muted-foreground",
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

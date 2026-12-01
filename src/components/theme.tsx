"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "System", Icon: Monitor },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

type ThemeValue = (typeof OPTIONS)[number]["value"];

// True only after the page has loaded in the browser (the saved theme is unknown on the server).
const subscribe = () => () => {};
function useHasMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

/** A pill-shaped segmented control for light / system / dark. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  /**
   * Switch theme with a circular reveal spreading from the clicked button.
   * Falls back to an instant switch where view transitions aren't supported
   * or the user prefers reduced motion.
   */
  const changeTheme = (value: ThemeValue, button: HTMLButtonElement) => {
    const root = document.documentElement;
    const resolved =
      value === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : value;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || reduceMotion || root.classList.contains(resolved)) {
      setTheme(value);
      return;
    }

    const rect = button.getBoundingClientRect();
    root.style.setProperty("--reveal-x", `${rect.left + rect.width / 2}px`);
    root.style.setProperty("--reveal-y", `${rect.top + rect.height / 2}px`);
    root.classList.add("theme-reveal");

    const transition = document.startViewTransition(() => {
      // Apply the class immediately so the "after" snapshot shows the new theme;
      // next-themes then records the choice.
      root.classList.remove("light", "dark");
      root.classList.add(resolved);
      root.style.colorScheme = resolved;
      setTheme(value);
    });
    transition.finished.finally(() => root.classList.remove("theme-reveal"));
  };

  return (
    <div className="inline-flex rounded-full bg-surface p-1" role="radiogroup" aria-label="Theme">
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={(e) => changeTheme(value, e.currentTarget)}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-full transition-[background-color,color,box-shadow] duration-200",
              active ? "bg-surface-raised text-foreground shadow-sm" : "text-subtle-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4 transition-transform duration-300", active && "rotate-[360deg]")} />
          </button>
        );
      })}
    </div>
  );
}

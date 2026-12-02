/**
 * Small, reusable building blocks. Material-inspired: large radii, tonal
 * containers instead of borders, pill-shaped controls.
 */
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/** A soft grey container with generous rounding. The main surface of the UI. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-[28px] bg-surface", className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: ComponentProps<"span"> & { tone?: "neutral" | "raised" | "positive" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "neutral" && "bg-surface-strong text-muted-foreground",
        tone === "raised" && "bg-surface-raised text-foreground",
        tone === "positive" && "bg-surface-strong text-positive",
        className,
      )}
      {...props}
    />
  );
}

export function Button({
  className,
  variant = "primary",
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "tonal" | "ghost" }) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,transform,opacity] duration-200 ease-[var(--ease-emphasized)] active:scale-[0.96]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        "disabled:pointer-events-none disabled:opacity-40",
        variant === "primary" && "bg-foreground text-background hover:bg-foreground/85",
        variant === "tonal" && "bg-surface-strong text-foreground hover:bg-border",
        variant === "ghost" && "text-muted-foreground hover:bg-surface hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function Progress({
  value,
  className,
  color = "var(--foreground)",
}: {
  value: number;
  className?: string;
  color?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-surface-strong", className)}
    >
      <div
        className="animate-grow-x h-full rounded-full transition-[width] duration-700 ease-[var(--ease-emphasized)]"
        style={{ width: `${Math.max(value, value > 0 ? 3 : 0)}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl font-normal tracking-tight text-foreground md:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-base text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 mt-14 text-2xl font-normal tracking-tight">{children}</h2>;
}

/** A quiet footnote saying which parts of a page are still sample data. */
export function SampleDataNotice({ children }: { children?: React.ReactNode }) {
  return (
    <p className="mt-16 text-center text-xs text-subtle-foreground">
      {children ?? "Prototype: everything on this page is sample data."}
    </p>
  );
}

"use client";

import { useSyncExternalStore } from "react";

/**
 * Today's date and a time-of-day greeting, read from the viewer's own clock.
 *
 * It must run in the browser, not on the server: the server may be in another
 * time zone (hosting usually runs on UTC), so it could greet you with the wrong
 * day or time. On the server, and for the first instant in the browser, the
 * text is invisible but still takes up its space, so nothing on the page jumps.
 */

function greetingFor(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Recheck every minute, so the greeting changes if the page is left open. */
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

// Returned as one string so React can tell when it has actually changed.
function getSnapshot() {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return `${date}|${greetingFor(now.getHours())}`;
}

const getServerSnapshot = () => null;

export function Greeting({ name }: { name: string }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [date, greeting] = snapshot?.split("|") ?? ["Wednesday 30 September", "Good afternoon"];
  const visibility = snapshot ? "animate-fade-in" : "invisible";

  return (
    <>
      <p className={`text-[15px] text-muted-foreground ${visibility}`}>{date}</p>
      <h1 className={`mt-2 text-5xl font-normal tracking-tight md:text-6xl ${visibility}`}>
        {greeting}, {name}.
      </h1>
    </>
  );
}

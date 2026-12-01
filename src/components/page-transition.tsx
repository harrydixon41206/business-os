import { ViewTransition } from "react";

/**
 * Wrap each page's content in this. On navigation the old page fades out and
 * the new one rises in (styles: `.page` in globals.css). It must live in each
 * page, not the layout, because layouts stay mounted between navigations.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

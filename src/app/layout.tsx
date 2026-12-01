import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/components/theme";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Business OS", template: "%s · Business OS" },
  description: "A business operating system with five AI advisers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={`${figtree.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-dvh font-sans">
        <ThemeProvider>
          <div className="flex min-h-dvh flex-col md:flex-row">
            <AppSidebar />
            <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 md:px-14 md:py-14">
              <div className="animate-rise-in mx-auto max-w-6xl">{children}</div>
            </main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}

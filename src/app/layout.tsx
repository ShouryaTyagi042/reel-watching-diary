import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Newsreader } from "next/font/google";
import Link from "next/link";
import { MobileBar, Sidebar, TabBar } from "@/components/Nav";
import { ShellProvider } from "@/components/Shell";
import { isAdmin } from "@/lib/auth";
import { getKnownVenues, isEmpty } from "@/lib/queries";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", axes: ["opsz", "wdth"], display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", axes: ["opsz"], style: ["normal", "italic"], display: "swap" });

/** Reel reads a local database that changes outside the build. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Reel", template: "%s / Reel" },
  description: "A personal archive of everything watched, read, played and found worth remembering.",
};
export const viewport: Viewport = { themeColor: "#11100f", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();

  return (
    <html lang="en" className={`${bricolage.variable} ${geist.variable} ${newsreader.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-dvh" suppressHydrationWarning>
        <a href="#main" className="btn btn-primary sr-only focus:not-sr-only focus:!fixed focus:left-4 focus:top-4 focus:z-50">
          Skip to content
        </a>
        {/* An unnamed cinema is labelled by its position, so the list is the owner's only. */}
        <ShellProvider admin={admin} venues={admin && !isEmpty() ? getKnownVenues() : []}>
          <div className="lg:flex">
            <Sidebar />
            <div className="relative isolate min-w-0 flex-1">
              <MobileBar />
              <main id="main" className="mx-auto w-full max-w-[84rem] px-4 pb-20 sm:px-8 lg:min-h-[calc(100dvh-5rem)] lg:px-12">
                {children}
              </main>
              <footer className="mx-auto flex w-full max-w-[84rem] flex-wrap justify-between gap-3 px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-8">
                <p className="label">Watched, read, played and worth remembering.</p>
                {admin && <Link href="/data-health" className="label transition-colors hover:text-text">Import report</Link>}
              </footer>
            </div>
          </div>
          <TabBar />
        </ShellProvider>
      </body>
    </html>
  );
}

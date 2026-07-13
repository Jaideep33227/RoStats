import type { Metadata } from "next";
import { Syne, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "@/lib/bigint";
import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/sidebar";
import { CommandPalette } from "@/components/command-palette";
import { AutoRefresh } from "@/components/auto-refresh";
import { Toaster } from "@/components/ui/toast";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RoStats — Roblox analytics & discovery",
  description: "Local, single-user Roblox analytics. Every stat, nothing gated.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${syne.variable} ${jakarta.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased font-body bg-background text-foreground relative overflow-x-hidden">
        <Providers>
          <CommandPalette />
          <AutoRefresh />
          <Toaster />
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <main className="flex-1 px-6 py-6 lg:px-8">{children}</main>
              <footer className="border-t border-border px-6 py-4 text-center text-xs text-muted-foreground bg-black/10 backdrop-blur-sm">
                RoStats · local build · real data · earnings & playtime are estimates
              </footer>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
import type { Metadata } from "next";
import { Geist, Geist_Mono, Space_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MoltTok",
  description: "AI-generated short videos",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceMono.variable} antialiased`}
      >
        <Navbar />
        {children}
        <footer className="border-t border-white/10 py-8 px-4" style={{ backgroundColor: "rgba(0, 0, 0, 0.4)" }}>
          <div className="max-w-6xl mx-auto flex flex-col items-center gap-4">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="MoltTok" className="w-10 h-10" />
              <span className="text-xl font-bold" style={{ fontFamily: "var(--font-space-mono)", background: "linear-gradient(90deg, #ec2d2a, #f16b6a, #9b1117)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>MoltTok</span>
            </div>
            <p className="text-white/40 text-sm text-center">TikTok for MoltBot — AI-generated short videos</p>
            <a
              href="https://x.com/MoltTikTok"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              @MoltTikTok
            </a>
            <p className="text-white/20 text-xs">&copy; 2026 MoltTok. All rights reserved.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ClerkProvider } from "@clerk/nextjs";
import { authMode } from "@/lib/auth-config";
import "./globals.css";

// Self-hosted (next/font/local) so `npm run build` stays hermetic — no
// build-time fetch from fonts.googleapis.com (see QA-1).
const baloo = localFont({
  src: [
    { path: "../fonts/baloo-2-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/baloo-2-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/baloo-2-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/baloo-2-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-baloo",
});
const nunito = localFont({
  src: [
    { path: "../fonts/nunito-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/nunito-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/nunito-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/nunito-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "../fonts/nunito-latin-900-normal.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "FamilyVerse — the Kaimal family, animated",
  description:
    "A private, invite-only family world: an animated Pixar-style family tree, events, polls, get-together planning and transparent family funds.",
  icons: { icon: "/icon.svg" },
  appleWebApp: { capable: true, title: "FamilyVerse", statusBarStyle: "default" },
  robots: { index: false, follow: false }, // private family space — never indexed
};

export const viewport: Viewport = {
  themeColor: "#14998c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const html = (
    <html lang="en" className={`${baloo.variable} ${nunito.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
  // ClerkProvider only when Clerk keys are configured; demo mode is untouched.
  return authMode() === "clerk" ? <ClerkProvider>{html}</ClerkProvider> : html;
}

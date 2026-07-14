import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { authMode } from "@/lib/auth-config";
import "./globals.css";

const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo", weight: ["500", "600", "700", "800"] });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", weight: ["400", "600", "700", "800", "900"] });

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

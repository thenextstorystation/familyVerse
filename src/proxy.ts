import { NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { authMode } from "@/lib/auth-config";

/**
 * Next 16 proxy (the renamed `middleware` convention).
 *
 * Clerk mode: clerkMiddleware() makes auth() available to the app.
 * Demo mode: pass-through no-op — the demo cookie session needs no proxy.
 * Keys are read at build/boot, so the static branch here is fine.
 */
const passThrough = () => NextResponse.next();

export default authMode() === "clerk" ? clerkMiddleware() : passThrough;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

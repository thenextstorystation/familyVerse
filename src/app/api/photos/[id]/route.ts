import { promises as fs } from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { readDb } from "@/lib/store";
import { getSessionMember } from "@/lib/session";
import { renderSeedScene } from "@/lib/photo-scenes";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/** Private, auth-gated photo delivery (spec: images never publicly indexable). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const me = await getSessionMember();
  if (!me) return new Response("Sign in first", { status: 401 });
  const { id } = await ctx.params;
  const db = await readDb();
  const photo = db.photos.find((p) => p.id === id);
  if (!photo) return new Response("Not found", { status: 404 });

  const seeded = renderSeedScene(photo.file);
  if (seeded) {
    return new Response(seeded, {
      headers: { "content-type": "image/svg+xml", "cache-control": "private, max-age=86400" },
    });
  }

  const ext = path.extname(photo.file).toLowerCase();
  const mime = MIME[ext];
  const safeName = path.basename(photo.file); // never allow traversal
  if (!mime || safeName !== photo.file) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(process.cwd(), "data", "uploads", safeName));
    return new Response(new Uint8Array(buf), {
      headers: { "content-type": mime, "cache-control": "private, max-age=86400" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

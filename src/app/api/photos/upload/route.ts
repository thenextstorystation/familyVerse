import { promises as fs } from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { mutateDb, newId } from "@/lib/store";
import { getSessionMember } from "@/lib/session";

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Photo upload (multipart). Swap seam: replace the local-disk write with
 * S3-compatible storage + signed URLs in production.
 */
export async function POST(req: NextRequest) {
  const me = await getSessionMember();
  if (!me) return new Response("Sign in first", { status: 401 });
  if (me.role === "viewer") return new Response("Viewers can't upload", { status: 403 });

  const form = await req.formData();
  const albumId = String(form.get("albumId") ?? "");
  const caption = String(form.get("caption") ?? "").trim() || undefined;
  const file = form.get("file");
  const back = new URL(`/memories/${albumId}`, req.url);

  if (!(file instanceof File) || file.size === 0) {
    back.searchParams.set("error", "Pick a photo to upload.");
    return Response.redirect(back, 303);
  }
  const ext = ALLOWED[file.type];
  if (!ext) {
    back.searchParams.set("error", "That file type isn't supported — JPG, PNG, WEBP or GIF please.");
    return Response.redirect(back, 303);
  }
  if (file.size > MAX_BYTES) {
    back.searchParams.set("error", "That photo is over 8 MB — most phones can export a smaller version.");
    return Response.redirect(back, 303);
  }

  const id = newId("ph");
  const filename = `${id}${ext}`;
  const dir = path.join(process.cwd(), "data", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));

  const ok = await mutateDb((db) => {
    if (!db.albums.some((a) => a.id === albumId)) return false;
    db.photos.unshift({
      id,
      albumId,
      file: filename,
      caption,
      uploadedBy: me.id,
      createdAt: new Date().toISOString(),
      tagged: [],
    });
    return true;
  });
  if (!ok) {
    back.searchParams.set("error", "That album doesn't exist anymore.");
    return Response.redirect(back, 303);
  }
  back.searchParams.set("uploaded", "1");
  return Response.redirect(back, 303);
}

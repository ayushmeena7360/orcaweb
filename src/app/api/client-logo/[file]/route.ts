import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOGO_DIR, LOGO_FILE_RE } from "@/lib/clients-store";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
};

/** Serves uploaded client logos. File names are random and never reused, so cache forever. */
export async function GET(_req: Request, ctx: RouteContext<"/api/client-logo/[file]">) {
  const { file } = await ctx.params;
  if (!LOGO_FILE_RE.test(file)) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(path.join(LOGO_DIR, file));
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": TYPES[file.split(".").pop()!],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        // opened directly, an image can never run script or load anything
        "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

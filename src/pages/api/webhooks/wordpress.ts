import { invalidateByTag } from "@vercel/functions";
import { createHash, timingSafeEqual } from "node:crypto";
import type { APIRoute } from "astro";

const SECRET_HEADER = "x-webhook-secret";

const env = import.meta.env as Record<string, string | undefined>;

const parsePayload = async (
  request: Request,
): Promise<Record<string, unknown>> => {
  const raw = await request.text();
  if (!raw) return {};

  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return Object.fromEntries(new URLSearchParams(raw));
  }
};

const resolveTags = (payload: Record<string, unknown>): string[] => {
  const explicitTags = payload.tags;
  if (Array.isArray(explicitTags) && explicitTags.length > 0) {
    return explicitTags.map(String);
  }

  const tags = new Set<string>(["content"]);
  const postType = String(
    payload.post_type ?? payload.postType ?? "",
  ).toLowerCase();
  const slug = String(payload.post_name ?? payload.slug ?? "");

  switch (postType) {
    case "module":
    case "modules":
      tags.add("modules");
      tags.add("languages");
      if (slug) tags.add(`module-${slug}`);
      break;
    case "languages":
    case "language":
      tags.add("languages");
      if (slug) tags.add(`language-${slug}`);
      break;
    case "post":
      tags.add("posts");
      if (slug) tags.add(`post-${slug}`);
      break;
    case "category":
      tags.add("categories");
      if (slug) tags.add(`category-${slug}`);
      break;
    default:
      break;
  }

  return [...tags];
};

const hasValidSecret = (received: string, secret: string): boolean => {
  const receivedDigest = createHash("sha256").update(received).digest();
  const expectedDigest = createHash("sha256").update(secret).digest();
  return timingSafeEqual(receivedDigest, expectedDigest);
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

export const POST: APIRoute = async ({ request }) => {
  const secret = env.WORDPRESS_WEBHOOK_SECRET;

  if (!secret) {
    return json({ message: "WORDPRESS_WEBHOOK_SECRET is not configured" }, 500);
  }

  const payload = await parsePayload(request);

  // WP Webhooks (free) cannot always send custom headers, so the secret is
  // also accepted from the query string or the request body.
  const receivedSecret =
    request.headers.get(SECRET_HEADER) ??
    new URL(request.url).searchParams.get("secret") ??
    (typeof payload.secret === "string" ? payload.secret : "");

  if (!hasValidSecret(receivedSecret, secret)) {
    return json({ message: "Unauthorized" }, 401);
  }

  const tags = resolveTags(payload);

  try {
    await invalidateByTag(tags);
    return json({ invalidated: tags }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[wordpress-webhook] cache invalidation failed:", message);
    const status = message.includes("429") ? 429 : 500;
    return json({ message }, status);
  }
};

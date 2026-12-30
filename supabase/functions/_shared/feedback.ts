// Public links deliberately work without an account. The gateway JWT check
// cannot validate publishable keys, so check this project's apikey here.
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
export const json = (value: unknown, status = 200, extra = {}) =>
  Response.json(value, { status, headers: { ...headers, ...extra } });

export interface Draft {
  userId: string;
  content: string;
}
interface RequestBody extends Draft {
  delay?: unknown;
  isAiRewritten?: unknown;
  approval?: unknown;
}

export async function handlePublic(
  request: Request,
  publishable: string | undefined,
  handle: (draft: RequestBody) => Promise<Response>,
) {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  if (!publishable || request.headers.get("apikey") !== publishable) {
    return json({ error: "Invalid project" }, 401);
  }
  if (Number(request.headers.get("content-length")) > 32_768) {
    return json({ error: "Size limit exceeded" }, 413);
  }
  const draft = await request.json().catch(() => null);
  if (
    typeof draft?.content !== "string" || draft.content.trim().length < 10 ||
    draft.content.length > 4000 ||
    typeof draft.userId !== "string" ||
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(draft.userId)
  ) {
    return json({ error: "Invalid feedback" }, 400);
  }
  try {
    return await handle(draft);
  } catch {
    return json({ error: "Service unavailable" }, 503);
  }
}

export const publicKey = () =>
  JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default;

export function database(path: string, body: unknown, prefer?: string) {
  const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
  if (!key) throw new Error("Missing server configuration");
  return fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/" + path, {
    method: "POST",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
}

// Sign the exact draft, recipient, edit type and insert ID. A retried
// submission reuses the same ID, and cannot change the approved text.
const encoder = new TextEncoder();
export function signingKey(secret: string) {
  if (!secret) throw new Error("Missing signing key");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
const payload = (
  id: string,
  expires: number,
  draft: Draft,
  rewritten: boolean,
) =>
  encoder.encode(
    JSON.stringify([id, expires, draft.userId, draft.content, rewritten]),
  );

export async function approve(
  key: CryptoKey,
  draft: Draft,
  rewritten: boolean,
  now = Date.now(),
) {
  const id = crypto.randomUUID();
  const expires = now + 3600000;
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    payload(id, expires, draft, rewritten),
  );
  return [id, expires, btoa(String.fromCharCode(...new Uint8Array(signature)))]
    .join(".");
}

export async function submission(
  key: CryptoKey,
  draft: RequestBody,
  now = Date.now(),
  jitter = Math.random(),
) {
  const { approval, isAiRewritten, delay } = draft;
  if (
    typeof approval !== "string" || approval.length > 128 ||
    typeof isAiRewritten !== "boolean" ||
    (delay !== "immediate" && delay !== "1week" && delay !== "1month")
  ) return null;
  const [id, time, signature, extra] = approval.split(".");
  if (
    !id || !signature || extra !== undefined || !Number.isSafeInteger(+time) ||
    +time <= now
  ) return null;
  try {
    const bytes = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
    if (
      !await crypto.subtle.verify(
        "HMAC",
        key,
        bytes,
        payload(id, +time, draft, isAiRewritten),
      )
    ) return null;
  } catch {
    return null;
  }
  const days = delay === "immediate"
    ? 0
    : (delay === "1week" ? 7 : 30) + (jitter * 4 - 2);
  return {
    id,
    user_id: draft.userId.toLowerCase(),
    content: draft.content,
    is_ai_rewritten: isAiRewritten,
    deliver_at: new Date(now + days * 86400000).toISOString(),
  };
}

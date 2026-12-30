import { database, publicKey } from "../_shared/feedback.ts";

const origins = ["https://blindspot.ltd", "https://www.blindspot.ltd"];
const events = [
  "page",
  "signup_requested",
  "dashboard",
  "link_copied",
  "feedback_sent",
];
const routes = ["home", "auth", "about", "truth", "reset", "love", "other"];
const source = /^(wa-0[1-8]|slack-all|slack-marketing|direct)$/;
const uuid =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const maxBytes = 512;

interface Activity {
  event: string;
  source: string;
  route: string;
  visitor: string;
}

function valid(value: unknown): value is Activity {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 4) {
    return false;
  }
  const row = value as Partial<Activity>;
  return typeof row.event === "string" && events.includes(row.event) &&
    typeof row.route === "string" && routes.includes(row.route) &&
    typeof row.source === "string" && source.test(row.source) &&
    typeof row.visitor === "string" && uuid.test(row.visitor);
}

export async function handleActivity(
  request: Request,
  getKey: () => string | undefined = publicKey,
  write = database,
) {
  const origin = request.headers.get("origin");
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  const respond = (status: number) => new Response(null, { status, headers });
  if (!origin || !origins.includes(origin)) return respond(403);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Headers", "apikey, content-type");
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (request.method === "OPTIONS") return respond(204);
  if (request.method !== "POST") return respond(405);
  try {
    const key = getKey();
    if (!key || request.headers.get("apikey") !== key) return respond(401);
    const type = request.headers.get("content-type")?.split(";")[0].trim();
    if (type?.toLowerCase() !== "application/json") return respond(415);
    if (Number(request.headers.get("content-length")) > maxBytes) {
      return respond(413);
    }
    if (!request.body) return respond(400);
    // Bound chunked bodies too, before decoding or parsing any JSON.
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    for await (const chunk of request.body) {
      if (size + chunk.length > maxBytes) return respond(413);
      bytes.set(chunk, size);
      size += chunk.length;
    }
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
    } catch {
      return respond(400);
    }
    if (!valid(body)) return respond(400);

    // Strip the browser UUID at the edge. Even the transient RPC argument
    // differs for each event kind. Postgres further scopes it to one bucket.
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(body.event + ":" + body.visitor.toLowerCase()),
    );
    const unattributed = body.event === "feedback_sent" ||
      body.route === "love" || body.route === "other";
    const result = await write("rpc/record_activity", {
      p_event: body.event,
      p_source: unattributed ? "direct" : body.source,
      p_route: body.event === "page" ? body.route : "all",
      p_token: btoa(String.fromCharCode(...new Uint8Array(digest))),
    });
    if (!result.ok) return respond(503);
    const accepted = await result.json();
    return respond(accepted === true ? 204 : accepted === false ? 429 : 503);
  } catch {
    return respond(503);
  }
}

import { createClient } from "@supabase/supabase-js";
import type { Database, Feedback } from "../../../src/types/database.ts";
import { json, publicKey } from "../_shared/feedback.ts";

const unauthorized = () => json({ error: "Authentication required" }, 401);
const unavailable = () => json({ error: "Feedback unavailable" }, 503);
const config = () => ({
  url: Deno.env.get("SUPABASE_URL"),
  key: publicKey(),
  fetch,
});

async function archiveFlag(request: Request) {
  if (!request.body) return;
  const bytes = new Uint8Array(256);
  let length = 0;
  for await (const chunk of request.body) {
    if (length + chunk.length > bytes.length) return;
    bytes.set(chunk, length);
    length += chunk.length;
  }
  const body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  if (typeof body?.archived === "boolean" && Object.keys(body).length === 1) {
    return body.archived as boolean;
  }
}

export async function handleList(
  request: Request,
  readContent: (
    row: Pick<Feedback, "id" | "user_id" | "content">,
  ) => Promise<string>,
  configure = config,
) {
  if (request.method === "OPTIONS") return json({});
  if (request.method !== "POST") return json({ error: "POST required" }, 405);
  const token = /^Bearer ([^\s,]+)$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!token) return unauthorized();
  const archived = await archiveFlag(request).catch(() => undefined);
  if (archived === undefined) return json({ error: "Invalid request" }, 400);
  try {
    const { url, key, fetch } = configure();
    if (!url || typeof key !== "string" || !key) return unavailable();
    if (request.headers.get("apikey") !== key) return unauthorized();

    // Authenticate this request and use the same bearer for row-level security.
    const db = createClient<Database>(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { headers: { Authorization: "Bearer " + token }, fetch },
    });
    const { data: { user }, error: authError } = await db.auth.getUser(token);
    if (authError || !user?.id) return unauthorized();

    const now = new Date();
    const query = db.from("feedback")
      .select(
        "id,user_id,content,is_ai_rewritten,deliver_at,is_read,deleted_at,archived_at,is_favorite,email_sent",
      )
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .lte("deliver_at", now.toISOString());
    const { data, error } = await (archived
      ? query.not("archived_at", "is", null).order("archived_at", {
        ascending: false,
      })
      : query.is("archived_at", null).order("deliver_at", {
        ascending: false,
      }));

    // Check the entire result before allowing any content to be decrypted.
    if (
      error || !data.every((row) =>
        row.user_id === user.id && row.deleted_at === null &&
        typeof row.id === "string" && typeof row.content === "string" &&
        (archived
          ? typeof row.archived_at === "string"
          : row.archived_at === null) &&
        Date.parse(row.deliver_at) <= now.getTime()
      )
    ) {
      return unavailable();
    }

    const feedback: Feedback[] = [];
    const batchSize = 4;
    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);
      feedback.push(
        ...await Promise.all(batch.map(async (row) => {
          const { id, user_id, content } = row;
          return {
            ...row,
            content: await readContent({ id, user_id, content }),
          };
        })),
      );
    }
    return json({ feedback });
  } catch {
    return unavailable();
  }
}

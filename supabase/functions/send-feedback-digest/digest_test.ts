import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../../src/types/database.ts";
import { renderFeedbackDigestEmail } from "../_shared/email-templates.ts";
import { createResendClient } from "../_shared/resend-client.ts";
import { handleDigest } from "./handler.ts";
import { isDigestDue, processDigests } from "./digest.ts";

const url = "https://example.invalid";
const now = new Date("2026-07-07T07:00:00Z");
const preferences = {
  email_notifications_enabled: true,
  notification_time: "07:00:00",
  timezone: "UTC",
};

Deno.test("only a POST with the exact configured digest secret can run", async () => {
  let calls = 0;
  const run = () => {
    calls++;
    return Promise.resolve({ success: 1, failures: 0, details: ["private"] });
  };
  for (const method of ["OPTIONS", "GET", "PUT", "DELETE"]) {
    const response = await handleDigest(
      new Request(url, { method }),
      "mock",
      run,
    );
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "POST");
  }
  const request = (headers: HeadersInit) =>
    new Request(url, { method: "POST", headers });
  const invalidHeaders: HeadersInit[] = [
    {},
    { Authorization: "Bearer mock" },
    { "x-digest-secret": "Mock" },
    { "x-digest-secret": "mock1" },
  ];
  for (const headers of invalidHeaders) {
    assert.equal(
      (await handleDigest(request(headers), "mock", run)).status,
      401,
    );
  }
  const valid = request({ "x-digest-secret": "mock" });
  for (const secret of [undefined, "", " "]) {
    assert.equal((await handleDigest(valid, secret, run)).status, 401);
  }
  assert.equal(calls, 0);
  const response = await handleDigest(valid, "mock", run);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: 1, failures: 0 });
  assert.equal(calls, 1);
  const failed = await handleDigest(
    valid,
    "mock",
    () => Promise.reject(new Error("private")),
  );
  assert.equal(failed.status, 500);
  assert.doesNotMatch(await failed.text(), /private/);
});

Deno.test("renders nickname and feedback as escaped text, preserving the view link", () => {
  const html = renderFeedbackDigestEmail({
    nickname: "<Sam & 'Alex'>",
    feedbacks: [{ id: "1", content: '"<img onerror=oops> & text"' }],
  });
  assert.ok(html.includes("hi &lt;Sam &amp; &#39;Alex&#39;&gt;,"));
  assert.ok(html.includes("&quot;&lt;img onerror=oops&gt; &amp; text&quot;"));
  assert.ok(!html.includes("<img onerror"));
  assert.ok(html.includes('href="https://blindspot.ltd/truth"'));
  assert.ok(html.includes("Someone shared feedback"));
  const multi = renderFeedbackDigestEmail({
    feedbacks: [{ id: "1", content: "one" }, { id: "2", content: "two" }],
  });
  assert.ok(multi.includes("hi,"));
  assert.ok(multi.includes("2 people shared feedback"));
});

Deno.test("hourly delivery uses local time and the schema defaults only for absent preferences", () => {
  const at = (time: string) => new Date(`2026-07-07T${time}:00Z`);
  assert.ok(isDigestDue(null, now));
  assert.ok(!isDigestDue(null, at("06:59")));
  assert.ok(!isDigestDue(null, at("08:00")));
  assert.ok(
    !isDigestDue({ ...preferences, email_notifications_enabled: false }, now),
  );
  const local = { ...preferences, timezone: "Africa/Johannesburg" };
  assert.ok(isDigestDue(local, at("05:00")));
  assert.ok(!isDigestDue(local, now));
  assert.ok(
    isDigestDue({ ...preferences, timezone: "Asia/Kathmandu" }, at("02:00")),
  );
  assert.ok(
    isDigestDue({ ...preferences, notification_time: "23:30:00" }, at("00:00")),
  );
  assert.ok(
    !isDigestDue({ ...preferences, notification_time: "07:30:00" }, now),
  );
});

function mockClient(respond: (url: URL, init: RequestInit) => Response) {
  return createClient<Database>(url, "mock", {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        Promise.resolve(respond(new URL(String(input)), init ?? {})),
    },
  });
}

Deno.test("queries only eligible feedback and skips opted-out, early and unverified recipients", async () => {
  const users = [
    "00000000-0000-4000-8000-000000000001",
    "00000000-0000-4000-8000-000000000002",
    "00000000-0000-4000-8000-000000000003",
    "00000000-0000-4000-8000-000000000004",
  ];
  const feedbackQueries: URLSearchParams[] = [];
  const authLookups: string[] = [];
  const updates: unknown[] = [];
  const db = mockClient(({ pathname, searchParams: query }, init) => {
    if (pathname === "/rest/v1/feedback") {
      feedbackQueries.push(query);
      if (query.get("select") === "user_id") {
        return Response.json(
          [...users, users[0]].map((user_id) => ({ user_id })),
        );
      }
      return Response.json([{ id: "item", content: "Feedback" }]);
    }
    if (pathname === "/rest/v1/user_preferences") {
      const id = query.get("user_id");
      if (id === "eq." + users[1]) {
        return Response.json([{
          ...preferences,
          email_notifications_enabled: false,
        }]);
      }
      if (id === "eq." + users[2]) {
        return Response.json([{
          ...preferences,
          notification_time: "09:00:00",
        }]);
      }
      return Response.json([preferences]);
    }
    if (pathname.startsWith("/auth/v1/admin/users/")) {
      const id = pathname.slice("/auth/v1/admin/users/".length);
      authLookups.push(id);
      return Response.json({
        id,
        email: "user@example.invalid",
        user_metadata: { nickname: "Alex" },
        email_confirmed_at: id === users[3] ? null : now.toISOString(),
      });
    }
    updates.push([pathname, JSON.parse(String(init.body))]);
    return new Response(null, { status: 204 });
  });

  const sent: string[] = [];
  const results = await processDigests(db, ({ to }) => {
    sent.push(to);
    return Promise.resolve(true);
  }, now);
  assert.deepEqual(results, { success: 1, failures: 0 });
  assert.deepEqual(sent, ["user@example.invalid"]);
  assert.deepEqual(authLookups, [users[0], users[3]]);
  assert.equal(feedbackQueries.length, 2);
  for (const query of feedbackQueries) {
    assert.equal(query.get("email_sent"), "eq.pending");
    assert.equal(query.get("is_read"), "eq.false");
    assert.equal(query.get("deleted_at"), "is.null");
    assert.equal(query.get("archived_at"), "is.null");
    assert.equal(query.get("deliver_at"), "lte." + now.toISOString());
  }
  assert.equal(feedbackQueries[1].get("user_id"), "eq." + users[0]);
  assert.deepEqual(updates, [
    ["/rest/v1/rpc/mark_feedback_emails_sent", {
      p_user_id: users[0],
      p_feedback_ids: ["item"],
      p_status: "sent",
    }],
    ["/rest/v1/email_notification_log", {
      user_id: users[0],
      feedback_ids: ["item"],
      status: "success",
    }],
  ]);
});

Deno.test("preference read failure prevents sending even at the default hour", async () => {
  const requests: string[] = [];
  const db = mockClient(({ pathname }) => {
    requests.push(pathname);
    return pathname === "/rest/v1/feedback"
      ? Response.json([{ user_id: "one" }])
      : Response.json({ message: "private" }, { status: 403 });
  });
  const result = await processDigests(db, () => Promise.resolve(true), now);
  assert.deepEqual(requests, [
    "/rest/v1/feedback",
    "/rest/v1/user_preferences",
  ]);
  assert.deepEqual(result, { success: 0, failures: 1 });
});

Deno.test("retrying a digest reuses its delivery key and keeps provider details private", async () => {
  const keys: Array<string | null> = [];
  const statuses = [429, 200, 400];
  const send = createResendClient("mock", (_url, init) => {
    keys.push(new Headers(init?.headers).get("Idempotency-Key"));
    return Promise.resolve(
      new Response("private", { status: statuses.shift() }),
    );
  });
  const message = {
    to: "user@example.invalid",
    subject: "subject",
    html: "body",
    feedbackIds: ["one", "two"],
  };
  await assert.rejects(send(message), { message: "digest delivery deferred" });
  assert.equal(await send(message), true);
  assert.equal(await send({ ...message, feedbackIds: ["three"] }), false);
  assert.match(keys[0] ?? "", /^digest\/[0-9a-f]{64}$/);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
});

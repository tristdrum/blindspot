import assert from "node:assert/strict";
import { handleActivity } from "./activity.ts";

const origin = "https://www.blindspot.ltd";
const key = () => "test";
const page = {
  event: "page",
  source: "wa-01",
  route: "home",
  visitor: "fe8aa902-a9c2-4672-86b2-013059d8db12",
};
function request(
  value: unknown = page,
  extra: Record<string, string> = {},
  method = "POST",
) {
  return new Request("https://example.test", {
    method,
    headers: {
      origin,
      apikey: key(),
      "content-type": "application/json",
      ...extra,
    },
    body: method !== "POST"
      ? undefined
      : typeof value === "string"
      ? value
      : JSON.stringify(value),
  });
}

Deno.test("only production origins can preflight and submit with the project key", async () => {
  let writes = 0;
  const write = () => {
    writes++;
    return Promise.resolve(Response.json(true));
  };
  for (const site of [origin, "https://blindspot.ltd"]) {
    const res = await handleActivity(
      request(page, { origin: site, apikey: "" }, "OPTIONS"),
      key,
      write,
    );
    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-origin"), site);
    assert.equal(res.headers.get("vary"), "Origin");
    assert.equal(
      res.headers.get("access-control-allow-headers"),
      "apikey, content-type",
    );
  }
  for (
    const site of ["", "null", "http://blindspot.ltd", origin + ".example.test"]
  ) {
    const res = await handleActivity(
      request(page, { origin: site }),
      key,
      write,
    );
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  }
  for (
    const [req, status] of [
      [request(page, {}, "GET"), 405],
      [request(page, { apikey: "wrong" }), 401],
      [request(page, { "content-type": "text/plain" }), 415],
      [request(page, { "content-length": "513" }), 413],
      [request(" ".repeat(513) + JSON.stringify(page)), 413],
    ] as const
  ) {
    assert.equal((await handleActivity(req, key, write)).status, status);
  }
  assert.equal(
    (await handleActivity(request(), () => undefined, write)).status,
    401,
  );
  assert.equal(writes, 0);
});

Deno.test("rejects extra fields, free text, unknown buckets and invalid IDs before writing", async () => {
  let writes = 0;
  for (
    const value of [
      null,
      "{",
      [page],
      { ...page, recipient: "unknown" },
      { ...page, event: undefined },
      { ...page, event: "signup" },
      { ...page, source: "wa-09" },
      { ...page, source: ["wa-01"] },
      { ...page, source: "all" },
      { ...page, source: "slack-general" },
      { ...page, route: "love/recipient" },
      { ...page, route: "all" },
      { ...page, visitor: "someone@example.test" },
      { ...page, visitor: [page.visitor] },
      { ...page, visitor: page.visitor.replace("-46", "-16") },
      { ...page, visitor: page.visitor.replace("-86", "-f6") },
    ]
  ) {
    const res = await handleActivity(request(value), key, () => {
      writes++;
      return Promise.resolve(Response.json(true));
    });
    assert.equal(res.status, 400);
    assert.equal(res.body, null);
  }
  assert.equal(writes, 0);
});

Deno.test("legacy clients cannot record feedback pageviews or submissions", async () => {
  let writes = 0;
  for (
    const [event, route] of [
      ["page", "love"],
      ["feedback_sent", "love"],
      ["feedback_sent", "home"],
      ["dashboard", "love"],
    ]
  ) {
    const req = request({ ...page, event, route, source: "direct" });
    const res = await handleActivity(req, key, () => {
      writes++;
      return Promise.resolve(Response.json(true));
    });
    assert.equal(res.status, 400);
    assert.equal(res.body, null);
  }
  assert.equal(writes, 0);
});

Deno.test("sends only bucket dimensions and an event-specific digest to the RPC", async () => {
  const tokens = new Map<string, string>();
  for (
    const [event, route, source] of [
      ["page", "home", "wa-01"],
      ["page", "auth", "wa-08"],
      ["page", "about", "slack-all"],
      ["page", "reset", "direct"],
      ["page", "other", "wa-08"],
      ["signup_requested", "auth", "slack-marketing"],
      ["dashboard", "truth", "slack-all"],
      ["link_copied", "truth", "wa-02"],
    ]
  ) {
    const req = request({ ...page, event, route, source });
    const res = await handleActivity(req, key, (path, data) => {
      assert.equal(path, "rpc/record_activity");
      const token = (data as { p_token: string }).p_token;
      assert.match(token, /^[A-Za-z0-9+/]{43}=$/);
      if (tokens.has(event)) assert.equal(token, tokens.get(event));
      tokens.set(event, token);
      assert.deepEqual(data, {
        p_token: token,
        p_event: event,
        p_source: route === "other" ? "direct" : source,
        p_route: event === "page" ? route : "all",
      });
      return Promise.resolve(Response.json(true));
    });
    assert.equal(res.status, 204);
    assert.equal(res.body, null);
  }
  assert.equal(new Set(tokens.values()).size, 4);
});

Deno.test("reports limits and fails closed without exposing database details", async () => {
  for (
    const [write, status] of [
      [() => Promise.resolve(Response.json(false)), 429],
      [() => Promise.resolve(Response.json(null)), 503],
      [() => Promise.resolve(new Response("internal", { status: 500 })), 503],
      [() => Promise.reject(new Error("internal")), 503],
    ] as const
  ) {
    const res = await handleActivity(request(), key, write);
    assert.equal(res.status, status);
    assert.equal(res.body, null);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
});

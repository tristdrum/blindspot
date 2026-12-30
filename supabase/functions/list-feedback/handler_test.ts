import assert from "node:assert/strict";
import type { Feedback } from "../../../src/types/database.ts";
import { handleList } from "./handler.ts";

const url = "https://example.invalid";
const key = "sb_publishable_test";
const bearer = "Bearer test";
const owner = "00000000-0000-4000-8000-000000000001";
const past = "2020-01-01T00:00:00Z";
const row: Feedback = {
  id: "1",
  user_id: owner,
  content: "sealed",
  is_ai_rewritten: true,
  deliver_at: past,
  is_read: false,
  deleted_at: null,
  archived_at: null,
  is_favorite: true,
  email_sent: "pending",
};

function request(
  value: unknown = { archived: false },
  authorization = bearer,
  apikey = key,
) {
  return new Request(url, {
    method: "POST",
    headers: { authorization, apikey, "Content-Type": "application/json" },
    body: typeof value === "string" ? value : JSON.stringify(value),
  });
}

function mock(
  rows: Feedback[] | Response,
  user = Response.json({ id: owner }),
) {
  const calls: URL[] = [];
  const fetch: typeof globalThis.fetch = (input, init) => {
    const uri = new URL(String(input));
    calls.push(uri);
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("authorization"), bearer);
    assert.equal(headers.get("apikey"), key);
    if (uri.pathname === "/auth/v1/user") return Promise.resolve(user);
    assert.equal(uri.pathname, "/rest/v1/feedback");
    return Promise.resolve(
      rows instanceof Response ? rows : Response.json(rows),
    );
  };
  return { calls, configure: () => ({ url, key, fetch }) };
}

const unused = () => Promise.reject(new Error("unexpected decryption"));

Deno.test("CORS preflight, bearer, project key and exact archive flag are required before lookup", async () => {
  const { configure, calls } = mock([]);
  const cors = await handleList(
    new Request(url, { method: "OPTIONS" }),
    unused,
    configure,
  );
  assert.equal(cors.status, 200);
  assert.match(
    cors.headers.get("access-control-allow-headers") ?? "",
    /authorization/,
  );
  for (
    const [req, status] of [
      [new Request(url), 405],
      [request(undefined, ""), 401],
      [request(undefined, "Basic test"), 401],
      [request(undefined, "Bearer one two"), 401],
      [request(undefined, bearer, "wrong"), 401],
      [request("{"), 400],
      [request(null), 400],
      [request({}), 400],
      [request({ archived: "false" }), 400],
      [request({ archived: false, userId: owner }), 400],
      [request({ archived: true, user_id: owner }), 400],
      [request(" ".repeat(257) + '{"archived":true}'), 400],
    ] as const
  ) {
    const res = await handleList(req, unused, configure);
    assert.equal(res.status, status);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  assert.equal(calls.length, 0);
});

Deno.test("unverified bearer never reaches the database", async () => {
  const { configure, calls } = mock(
    [],
    Response.json({ message: "private" }, { status: 401 }),
  );
  const res = await handleList(request(), unused, configure);
  assert.equal(res.status, 401);
  assert.doesNotMatch(await res.text(), /private/);
  assert.deepEqual(calls.map(({ pathname }) => pathname), ["/auth/v1/user"]);
});

for (const archived of [false, true]) {
  Deno.test(
    "reads the authenticated owner's " + (archived ? "archive" : "inbox") +
      " in order",
    async () => {
      const rows = Array.from({ length: 9 }, (_, index) => ({
        ...row,
        id: String(index),
        archived_at: archived ? past : null,
      }));
      const { configure, calls } = mock(rows);
      let active = 0;
      let peak = 0;
      const start = Date.now();
      const res = await handleList(request({ archived }), async (item) => {
        assert.deepEqual(Object.keys(item).sort(), [
          "content",
          "id",
          "user_id",
        ]);
        assert.equal(item.user_id, owner);
        assert.equal(item.content, "sealed");
        peak = Math.max(peak, ++active);
        await Promise.resolve();
        active--;
        return "opened " + item.id;
      }, configure);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.deepEqual(calls.map(({ pathname }) => pathname), [
        "/auth/v1/user",
        "/rest/v1/feedback",
      ]);
      const query = calls[1].searchParams;
      assert.equal(query.get("user_id"), "eq." + owner);
      assert.equal(query.get("deleted_at"), "is.null");
      assert.equal(
        query.get("archived_at"),
        archived ? "not.is.null" : "is.null",
      );
      assert.equal(
        query.get("order"),
        archived ? "archived_at.desc" : "deliver_at.desc",
      );
      assert.deepEqual(
        query.get("select")?.split(",").sort(),
        Object.keys(row).sort(),
      );
      const due = query.get("deliver_at") ?? "";
      assert.match(due, /^lte\./);
      const cutoff = Date.parse(due.slice(4));
      assert.ok(cutoff >= start && cutoff <= Date.now());
      assert.equal(peak, 4);
      assert.deepEqual(await res.json(), {
        feedback: rows.map((item) => ({
          ...item,
          content: "opened " + item.id,
        })),
      });
    },
  );
}

Deno.test("fails closed before decoding any row if lookup fails or returns an ineligible row", async () => {
  let reads = 0;
  for (
    const rows of [
      Response.json({ message: "private" }, { status: 403 }),
      [row, { ...row, user_id: "other" }],
      [row, { ...row, archived_at: past }],
      [row, { ...row, deleted_at: past }],
      [row, { ...row, deliver_at: "9999-01-01T00:00:00Z" }],
    ]
  ) {
    const res = await handleList(request(), () => {
      reads++;
      return Promise.resolve("opened");
    }, mock(rows).configure);
    assert.equal(res.status, 503);
    assert.doesNotMatch(await res.text(), /private|sealed|opened/);
  }
  assert.equal(reads, 0);
});

Deno.test("a later decryption error returns neither raw nor partially decoded feedback", async () => {
  const rows = Array.from(
    { length: 5 },
    (_, id) => ({ ...row, id: String(id) }),
  );
  const res = await handleList(request(), (item) => {
    if (item.id === "4") throw new Error("private");
    return Promise.resolve("opened");
  }, mock(rows).configure);
  assert.equal(res.status, 503);
  assert.doesNotMatch(await res.text(), /private|sealed|opened|user_id/);
  const empty = await handleList(request(), unused, mock([]).configure);
  assert.deepEqual(await empty.json(), { feedback: [] });
});

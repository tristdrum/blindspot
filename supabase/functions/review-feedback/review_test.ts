import assert from "node:assert/strict";
import { review } from "./review.ts";
import {
  approve,
  handlePublic,
  signingKey,
  submission,
} from "../_shared/feedback.ts";

const keys = { personal: "p", groq: "g", together: "t" };
const draft = {
  userId: "fe8aa902-a9c2-4672-86b2-013059d8db12",
  content: "Please listen to others.",
};
const answer = (choice: string) =>
  Response.json({ answers: [{ name: "category", type: "choice", choice }] });
const completion = (value: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] });

for (
  const category of ["approve", "insult", "irrelevant", "elaborate", "reject"]
) {
  Deno.test(
    "Decisions classifies " + category + " and limits rewrites",
    async () => {
      const calls: string[] = [];
      const text = "Please let everyone finish speaking.";
      const result = await review(draft.content, keys, (url, init) => {
        calls.push(url);
        const body = JSON.parse(String(init.body));
        assert.equal(body.input, draft.content);
        assert.ok(init.signal);
        if (url.endsWith("/decisions")) {
          assert.equal(body.model, "gpt-6-luna");
          assert.equal(body.questions[0].choices.length, 5);
          return Promise.resolve(answer(category));
        }
        assert.equal(url, "https://api.openai.com/v1/responses");
        assert.equal(body.model, "gpt-6-luna");
        assert.deepEqual(body.reasoning, { effort: "low" });
        assert.equal(body.max_output_tokens, 768);
        assert.equal(body.store, false);
        return Promise.resolve(
          Response.json({
            output: [
              { type: "reasoning", summary: [] },
              {
                type: "message",
                content: [{
                  type: "output_text",
                  text: JSON.stringify({ suggestedContent: text }),
                }],
              },
            ],
          }),
        );
      });
      assert.equal(result?.provider, "decisions");
      assert.equal(result?.category, category);
      assert.equal(
        result?.approved,
        ["approve", "elaborate"].includes(category),
      );
      const rewrite = ["reject", "elaborate"].includes(category);
      assert.equal(result?.suggestedContent, rewrite ? text : undefined);
      assert.equal(calls.length, rewrite ? 2 : 1);
    },
  );
}

Deno.test("a null optional rewrite preserves the Decisions classification without fallback", async () => {
  for (
    const [category, approved] of [["elaborate", true], [
      "reject",
      false,
    ]] as const
  ) {
    const calls: string[] = [];
    const result = await review(draft.content, keys, (url) => {
      calls.push(url);
      if (url.endsWith("/decisions")) return Promise.resolve(answer(category));
      return Promise.resolve(
        Response.json({
          output: [
            { type: "reasoning", summary: [] },
            {
              type: "message",
              content: [{
                type: "output_text",
                text: JSON.stringify({ suggestedContent: null }),
              }],
            },
          ],
        }),
      );
    });
    assert.equal(result?.provider, "decisions");
    assert.equal(result?.category, category);
    assert.equal(result?.approved, approved);
    assert.equal(result?.suggestedContent, undefined);
    assert.equal(calls.length, 2);
  }
});

Deno.test("a failed optional rewrite cannot override a rejection", async () => {
  const result = await review(
    draft.content,
    keys,
    (url) =>
      Promise.resolve(
        url.endsWith("/decisions")
          ? answer("reject")
          : new Response(null, { status: 429 }),
      ),
  );
  assert.equal(result?.approved, false);
  assert.equal(result?.suggestedContent, undefined);
});

Deno.test("a refusal stops provider selection", async () => {
  let count = 0;
  const result = await review(draft.content, keys, () => {
    count++;
    return Promise.resolve(
      Response.json({ answers: [{ name: "category", type: "refusal" }] }),
    );
  });
  assert.equal(result, null);
  assert.equal(count, 1);
});

Deno.test("timeouts use Groq and never trust provider-supplied approval flags", async () => {
  const result = await review(draft.content, keys, (url) => {
    if (url.endsWith("/decisions")) {
      throw new DOMException("timeout", "TimeoutError");
    }
    return Promise.resolve(
      completion({
        category: "insult",
        approved: true,
        suggestedContent: "not a safe rewrite",
      }),
    );
  });
  assert.equal(result?.provider, "groq");
  assert.equal(result?.approved, false);
  assert.equal(result?.suggestedContent, undefined);
});

Deno.test("invalid decision and failed Groq reach Together in order", async () => {
  const hosts: string[] = [];
  const result = await review(draft.content, keys, (url) => {
    hosts.push(new URL(url).hostname);
    return Promise.resolve(
      hosts.length === 1
        ? answer("unexpected")
        : hosts.length === 2
        ? new Response(null, { status: 429 })
        : completion({ category: "approve" }),
    );
  });
  assert.deepEqual(hosts, [
    "api.openai.com",
    "api.groq.com",
    "api.together.xyz",
  ]);
  assert.equal(result?.provider, "together");
});

Deno.test("missing credentials and broken providers never approve", async () => {
  assert.equal(await review(draft.content, {}), null);
  assert.equal(
    await review(
      draft.content,
      keys,
      () => Promise.resolve(new Response("invalid")),
    ),
    null,
  );
});

Deno.test("public intake checks method, key, malformed bodies, recipient and size before billing", async () => {
  for (
    const [method, apikey, value, status] of [
      ["OPTIONS", "", null, 200],
      ["GET", "", null, 405],
      ["POST", "", draft, 401],
      ["POST", "test", null, 400],
      ["POST", "test", { ...draft, userId: "bad" }, 400],
      ["POST", "test", { ...draft, content: " ".repeat(20) }, 400],
      ["POST", "test", { ...draft, content: "x".repeat(4001) }, 400],
      ["POST", "test", draft, 204],
    ] as const
  ) {
    const res = await handlePublic(
      new Request("https://example.test", {
        method,
        headers: { apikey },
        body: value ? JSON.stringify(value) : undefined,
      }),
      "test",
      () => Promise.resolve(new Response(null, { status: 204 })),
    );
    assert.equal(res.status, status);
  }
});

Deno.test("approval binds recipient, exact text and rewrite flag, expires, and uses one insert ID", async () => {
  const key = await signingKey("test-fixture");
  const now = Date.now();
  const row = {
    ...draft,
    approval: await approve(key, draft, false, now),
    isAiRewritten: false,
    delay: "immediate",
  };
  const first = await submission(key, row, now);
  assert.ok(first?.id);
  assert.equal(first.deliver_at, new Date(now).toISOString());
  assert.equal((await submission(key, row, now + 50))?.id, first.id);
  for (
    const change of [
      { content: draft.content + "x" },
      { userId: "other" },
      { isAiRewritten: true },
      { approval: "" },
      { delay: "other" },
    ]
  ) assert.equal(await submission(key, { ...row, ...change }, now), null);
  assert.equal(await submission(key, row, now + 3600000), null);
});

Deno.test("rewrite delivery preserves the original delay windows", async () => {
  const key = await signingKey("test-fixture");
  const now = Date.now();
  const approval = await approve(key, draft, true, now);
  for (const [delay, days] of [["1week", 7], ["1month", 30]] as const) {
    for (const jitter of [0, 0.5, 1]) {
      const row = await submission(
        key,
        { ...draft, approval, isAiRewritten: true, delay },
        now,
        jitter,
      );
      assert.ok(row?.is_ai_rewritten);
      assert.equal(
        Date.parse(row.deliver_at) - now,
        (days + jitter * 4 - 2) * 86400000,
      );
    }
  }
});

Deno.test("the approved recipient matches PostgreSQL's canonical UUID representation", async () => {
  const key = await signingKey("test-fixture");
  const upper = { ...draft, userId: draft.userId.toUpperCase() };
  const approval = await approve(key, upper, false);
  const row = await submission(key, {
    ...upper,
    approval,
    isAiRewritten: false,
    delay: "immediate",
  });
  assert.equal(row?.user_id, draft.userId);
});

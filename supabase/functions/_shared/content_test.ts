import assert from "node:assert/strict";
import { readFeedbackContent, sealFeedbackContent } from "./content.ts";

const row = {
  id: "row-a",
  user_id: "owner-a",
  content: "  Thank you for asking.\n👋  ",
};

// A stub for the transport boundary only. A real workspace round trip is a
// separate deployment check and cannot be inferred from this suite.
function fixture() {
  let payload: string | undefined;
  return {
    encrypt(value: string) {
      payload = value;
      return Promise.resolve({ test: 1 });
    },
    decrypt() {
      return Promise.resolve(payload);
    },
  };
}

Deno.test("keeps exact text and checks both row and recipient on read", async () => {
  const codec = fixture();
  const content = await sealFeedbackContent(row, codec);
  assert.match(content, /^cs:v1:/);
  assert.ok(!content.includes(row.content));
  assert.equal(
    await readFeedbackContent({ ...row, content }, codec),
    row.content,
  );
  for (const change of [{ id: "row-b" }, { user_id: "owner-b" }]) {
    await assert.rejects(
      readFeedbackContent({ ...row, content, ...change }, codec),
      /Feedback unavailable/,
    );
  }
});

Deno.test("malformed or unrecognised protected values never pass as legacy text", async () => {
  for (const content of ["cs:v1:{", "cs:v1:{}", "cs:v2:anything"]) {
    await assert.rejects(
      readFeedbackContent({ ...row, content }, fixture()),
      /protected content|Feedback unavailable/,
    );
  }
});

Deno.test("provider errors cannot silently fall back to unencrypted storage", async () => {
  const failed = () => Promise.reject(new Error("private provider details"));
  const codec = { encrypt: failed, decrypt: failed };
  await assert.rejects(sealFeedbackContent(row, codec));
  await assert.rejects(
    readFeedbackContent({ ...row, content: "cs:v1:{}" }, codec),
    { message: "Feedback unavailable" },
  );
  await assert.rejects(
    sealFeedbackContent(row, {
      ...codec,
      encrypt: () => Promise.resolve(null),
    }),
  );
});

Deno.test("the post-migration reader rejects raw text", async () => {
  await assert.rejects(
    readFeedbackContent(row, fixture()),
    /Expected protected content/,
  );
});

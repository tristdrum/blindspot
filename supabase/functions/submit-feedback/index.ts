import {
  database,
  handlePublic,
  json,
  publicKey,
  signingKey,
  submission,
} from "../_shared/feedback.ts";

Deno.serve((request) =>
  handlePublic(request, publicKey(), async (draft) => {
    const row = await submission(
      await signingKey(Deno.env.get("FEEDBACK_SIGNING_KEY") ?? ""),
      draft,
    );
    if (!row) return json({ error: "Review required" }, 400);
    const response = await database(
      "feedback?on_conflict=id",
      row,
      "resolution=ignore-duplicates,return=minimal",
    );
    if (!response.ok) throw new Error("Insert failed");
    return json({ ok: true });
  })
);

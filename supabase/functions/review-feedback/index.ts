import {
  approve,
  database,
  handlePublic,
  json,
  publicKey,
  signingKey,
} from "../_shared/feedback.ts";
import { review } from "./review.ts";

Deno.serve((request) =>
  handlePublic(request, publicKey(), async (draft) => {
    const limit = await database("rpc/reserve_feedback_review", {
      recipient: draft.userId,
    });
    if (!limit.ok) throw new Error("Review budget unavailable");
    if (await limit.json() !== true) {
      return json({ error: "Review unavailable" }, 429);
    }
    const result = await review(draft.content, {
      personal: Deno.env.get("BLINDSPOT_OPENAI_KEY"),
      groq: Deno.env.get("GROQ_API_KEY"),
      together: Deno.env.get("TOGETHER_API_KEY"),
    });
    if (!result) return json({ error: "Review unavailable" }, 503);
    const key = await signingKey(Deno.env.get("FEEDBACK_SIGNING_KEY") ?? "");
    const { provider, ...response } = result;
    return json(
      {
        ...response,
        approval: result.approved
          ? await approve(key, draft, false)
          : undefined,
        rewriteApproval: result.suggestedContent
          ? await approve(
            key,
            { ...draft, content: result.suggestedContent },
            true,
          )
          : undefined,
      },
      200,
      { "X-Review-Provider": provider },
    );
  })
);

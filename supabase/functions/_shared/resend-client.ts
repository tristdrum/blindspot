export type SendEmail = (message: {
  to: string;
  subject: string;
  html: string;
  feedbackIds: string[];
}) => Promise<boolean>;

export function createResendClient(apiKey: string, request = fetch): SendEmail {
  return async ({ to, subject, html, feedbackIds }) => {
    // A repeated invocation after an interrupted status update should not resend the same digest.
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(feedbackIds.join(",")),
    );
    const key = Array.from(
      new Uint8Array(hash),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    const response = await request("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "Idempotency-Key": `digest/${key}`,
      },
      body: JSON.stringify({
        from: "blindspot <feedback@updates.blindspot.ltd>",
        to,
        subject,
        html,
        reply_to: "support@updates.blindspot.ltd",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    // Provider errors can include addresses or message bodies.
    await response.body?.cancel();
    // A concurrent send or temporary outage must leave the items pending.
    if ([408, 409, 429].includes(response.status) || response.status >= 500) {
      throw new Error("digest delivery deferred");
    }
    return response.ok;
  };
}

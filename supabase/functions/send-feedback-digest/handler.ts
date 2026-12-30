type DigestResult = { success: number; failures: number };

export async function handleDigest(
  request: Request,
  secret: string | undefined,
  run: () => Promise<DigestResult>,
): Promise<Response> {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (!secret?.trim() || request.headers.get("x-digest-secret") !== secret) {
    return new Response(null, { status: 401 });
  }

  try {
    const { success, failures } = await run();
    return Response.json({ success, failures }, {
      status: failures ? 500 : 200,
    });
  } catch {
    return Response.json({ error: "digest processing failed" }, {
      status: 500,
    });
  }
}

export const createResendClient = () => {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set");
  }
  return { apiKey };
};

export const sendEmail = async (
  resendClient: { apiKey: string },
  to: string,
  subject: string,
  html: string,
  replyTo?: string
) => {
  const from = "blindspot <thoughts@updates.blindspot.ltd>";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendClient.apiKey}`,
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html,
        reply_to: replyTo || "support@updates.blindspot.ltd",
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorData}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
};

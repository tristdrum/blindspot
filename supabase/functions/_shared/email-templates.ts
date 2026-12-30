import type { DigestEmail } from "./types.ts";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export const renderFeedbackDigestEmail = (user: DigestEmail): string => {
  const feedbackCount = user.feedbacks.length;
  const greeting = user.nickname ? `hi ${escapeHtml(user.nickname)},` : "hi,";
  const subtitle = feedbackCount === 1
    ? "Someone shared feedback with you:"
    : `${feedbackCount} people shared feedback with you:`;

  const feedbackItems = user.feedbacks
    .map(
      (feedback, index) => `
    <div style="text-align: left; margin-bottom: 0;">
      <p style="font-size: 16px; color: #374151; margin: 16px 0; line-height: 1.6; font-style: italic; padding-left: 16px; border-left: 2px solid #e5e7eb;">
        "${escapeHtml(feedback.content)}"
      </p>
      ${
        index < user.feedbacks.length - 1
          ? '<div style="height: 1px; background: #e5e7eb; margin: 24px 0;"></div>'
          : ""
      }
    </div>
  `,
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New feedback - blindspot</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-weight: 100; background: linear-gradient(135deg, #1f2937 0%, #111827 50%, #000000 100%); min-height: 100vh; color: #ffffff;">
      <div style="max-width: 500px; margin: 0 auto; padding: 60px 40px;">
        <div style="background: #f8f9fa; border-radius: 16px; padding: 48px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04); text-align: center;">
          <img
            src="https://qhporcxkujdqindxevyn.supabase.co/storage/v1/object/public/public-web-assets/blindspot.png"
            alt="blindspot"
            width="40"
            height="40"
            style="width: 40px; height: 40px; margin: 0 auto 20px; display: block;"
          />
          
          <h1 style="font-size: 24px; font-weight: 100; color: #111827; margin: 0 0 32px 0; letter-spacing: -0.025em;">blindspot</h1>
          
          <p style="font-size: 16px; color: #374151; margin: 0 0 8px 0; text-align: left;">
            ${greeting}
          </p>
          
          <p style="font-size: 16px; color: #6b7280; margin: 0 0 32px 0; line-height: 1.5; text-align: left;">
            ${subtitle}
          </p>
          
          <div style="margin-bottom: 32px;">
            ${feedbackItems}
          </div>
          
          <a href="https://blindspot.ltd/truth" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #9333ea 100%); color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 8px; font-size: 16px; font-weight: 100; margin-top: 16px;">
            view
          </a>
        </div>
      </div>
    </body>
    </html>
  `;
};

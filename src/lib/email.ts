export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

/**
 * Sends transactional notifications via Resend when configured,
 * or safely logs structured preview details in development mode.
 */
export async function sendTransactionalEmail(msg: EmailMessage): Promise<{
  sent: boolean;
  provider: string;
}> {
  const provider = process.env.EMAIL_PROVIDER ?? "console";
  const resendKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM ?? "Celebration Treasure <hello@celebrationtreasure.com>";

  if (provider === "resend" && resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [msg.to],
          subject: msg.subject,
          html: msg.html,
        }),
      });
      return { sent: response.ok, provider: "resend" };
    } catch {
      return { sent: false, provider: "resend" };
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(`[Email:${provider}] To=${msg.to} | Subject="${msg.subject}"`);
  }
  return { sent: true, provider };
}

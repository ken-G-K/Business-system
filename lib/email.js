// Sends email via Resend's HTTP API directly (no SDK needed).
// Requires RESEND_API_KEY and EMAIL_FROM in your environment variables.

export async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.error("RESEND_API_KEY or EMAIL_FROM is not set — cannot send email.");
    throw new Error("Email is not configured on this server yet.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("Resend error:", res.status, body);
    throw new Error("Could not send the email.");
  }
}

import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { generateResetToken } from "../../../../lib/auth";
import { sendEmail } from "../../../../lib/email";

const RESET_MINUTES = 30;

export async function POST(req) {
  const { usernameOrEmail } = await req.json().catch(() => ({}));
  if (!usernameOrEmail) {
    return NextResponse.json({ error: "Enter your username or email." }, { status: 400 });
  }

  // Always respond the same way whether or not the account exists,
  // so this endpoint can't be used to check which usernames are valid.
  const generic = { message: "If that account exists, we've sent a reset link to its email address." };

  const value = usernameOrEmail.trim().toLowerCase();
  const rows = await sql`
    select id, name, email from users where username = ${value} or lower(email) = ${value}
  `;
  const user = rows[0];

  if (!user || !user.email) {
    return NextResponse.json(generic);
  }

  const { token, tokenHash } = generateResetToken();
  const expiresAt = new Date(Date.now() + RESET_MINUTES * 60 * 1000);

  await sql`
    insert into password_resets (user_id, token_hash, expires_at)
    values (${user.id}, ${tokenHash}, ${expiresAt.toISOString()})
  `;

  const appUrl = process.env.APP_URL || req.nextUrl.origin;
  const resetLink = `${appUrl}/reset-password?token=${token}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your password",
      html: `
        <p>Hi ${user.name},</p>
        <p>Someone requested a password reset for your account. Click the link below to set a new password. This link expires in ${RESET_MINUTES} minutes.</p>
        <p><a href="${resetLink}">${resetLink}</a></p>
        <p>If you didn't request this, you can ignore this email — your password won't change.</p>
      `,
    });
  } catch (e) {
    console.error("Failed to send reset email:", e.message);
    // Still return the generic response — don't reveal whether the account exists.
  }

  return NextResponse.json(generic);
}

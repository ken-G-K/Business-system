import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { hashResetToken, hashPassword } from "../../../../lib/auth";

export async function POST(req) {
  const { token, password } = await req.json().catch(() => ({}));
  if (!token || !password) {
    return NextResponse.json({ error: "Missing token or password." }, { status: 400 });
  }
  if (password.length < 4) {
    return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
  }

  const tokenHash = hashResetToken(token);
  const rows = await sql`
    select * from password_resets
    where token_hash = ${tokenHash} and used = false and expires_at > now()
  `;
  const reset = rows[0];
  if (!reset) {
    return NextResponse.json({ error: "This reset link is invalid or has expired. Request a new one." }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  await sql.begin(async (tx) => {
    await tx`update users set password_hash = ${passwordHash} where id = ${reset.user_id}`;
    await tx`update password_resets set used = true where id = ${reset.id}`;
  });

  return NextResponse.json({ ok: true });
}

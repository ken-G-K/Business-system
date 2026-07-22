import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { verifyPassword, createSessionToken, setSessionCookie } from "../../../../lib/auth";

export async function POST(req) {
  const { username, password } = await req.json().catch(() => ({}));
  if (!username || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  const rows = await sql`select * from users where username = ${username.trim().toLowerCase()}`;
  const user = rows[0];
  if (!user) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const token = await createSessionToken({ userId: user.id });
  await setSessionCookie(token);

  return NextResponse.json({
    id: user.id,
    name: user.name,
    username: user.username,
    isAdmin: user.is_admin,
    permissions: user.permissions,
  });
}

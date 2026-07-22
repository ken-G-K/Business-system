import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { requireUser } from "../../../lib/apiAuth";
import { hashPassword, verifyPassword } from "../../../lib/auth";

export async function PATCH(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await req.json();

  if (body.email !== undefined) {
    await sql`update users set email = ${body.email || null} where id = ${user.id}`;
  }

  if (body.newPassword) {
    if (!body.currentPassword) {
      return NextResponse.json({ error: "Enter your current password to set a new one." }, { status: 400 });
    }
    const [row] = await sql`select password_hash from users where id = ${user.id}`;
    const valid = await verifyPassword(body.currentPassword, row.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    if (body.newPassword.length < 4) {
      return NextResponse.json({ error: "New password must be at least 4 characters." }, { status: 400 });
    }
    const passwordHash = await hashPassword(body.newPassword);
    await sql`update users set password_hash = ${passwordHash} where id = ${user.id}`;
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireAdmin } from "../../../lib/apiAuth";
import { hashPassword } from "../../../lib/auth";
import { MODULES } from "../../../lib/permissions";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const rows = await sql`
    select id, name, username, email, is_admin, permissions, branch_id, created_at from users order by created_at asc
  `;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const { name, username, password, isAdmin, permissions, branchId, email } = body;

  if (!name || !username || !password) {
    return NextResponse.json({ error: "Name, username and password are required." }, { status: 400 });
  }
  if (password.length < 4) {
    return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
  }

  const validModules = (permissions || []).filter((p) => MODULES.some((m) => m.id === p));
  const passwordHash = await hashPassword(password);

  try {
    const rows = await sql`
      insert into users (name, username, email, password_hash, is_admin, permissions, branch_id)
      values (${name}, ${username.trim().toLowerCase()}, ${email || null}, ${passwordHash}, ${!!isAdmin}, ${validModules}, ${branchId || null})
      returning id, name, username, email, is_admin, permissions, branch_id, created_at
    `;
    return NextResponse.json(camelize(rows[0]));
  } catch (e) {
    if (String(e.message).includes("unique")) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create user." }, { status: 400 });
  }
}

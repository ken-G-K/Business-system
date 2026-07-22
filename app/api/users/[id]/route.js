import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { camelize } from "../../../../lib/serialize";
import { requireAdmin } from "../../../../lib/apiAuth";
import { hashPassword } from "../../../../lib/auth";
import { MODULES } from "../../../../lib/permissions";

export async function PATCH(req, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();

  if (Array.isArray(body.permissions)) {
    const validModules = body.permissions.filter((p) => MODULES.some((m) => m.id === p));
    await sql`update users set permissions = ${validModules} where id = ${params.id}`;
  }
  if (body.name) {
    await sql`update users set name = ${body.name} where id = ${params.id}`;
  }
  if (body.email !== undefined) {
    await sql`update users set email = ${body.email || null} where id = ${params.id}`;
  }
  if (typeof body.isAdmin === "boolean") {
    await sql`update users set is_admin = ${body.isAdmin} where id = ${params.id}`;
  }
  if (body.branchId !== undefined) {
    await sql`update users set branch_id = ${body.branchId || null} where id = ${params.id}`;
  }
  if (body.password) {
    if (body.password.length < 4) {
      return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
    }
    const passwordHash = await hashPassword(body.password);
    await sql`update users set password_hash = ${passwordHash} where id = ${params.id}`;
  }

  const rows = await sql`
    select id, name, username, email, is_admin, permissions, branch_id, created_at from users where id = ${params.id}
  `;
  return NextResponse.json(camelize(rows[0]));
}

export async function DELETE(req, { params }) {
  const { error, user } = await requireAdmin();
  if (error) return error;
  if (user.id === params.id) {
    return NextResponse.json({ error: "You can't delete your own account while logged in as it." }, { status: 400 });
  }
  await sql`delete from users where id = ${params.id}`;
  return NextResponse.json({ ok: true });
}

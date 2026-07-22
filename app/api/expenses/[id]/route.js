import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { requirePermission } from "../../../../lib/apiAuth";

export async function DELETE(req, { params }) {
  const { error } = await requirePermission("expenses");
  if (error) return error;
  await sql`delete from expenses where id = ${params.id}`;
  return NextResponse.json({ ok: true });
}

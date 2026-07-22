import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { requirePermission } from "../../../../lib/apiAuth";

export async function DELETE(req, { params }) {
  const { error } = await requirePermission("setup");
  if (error) return error;
  await sql`delete from suppliers where id = ${params.id}`;
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { camelize } from "../../../../lib/serialize";
import { requirePermission } from "../../../../lib/apiAuth";

export async function PATCH(req, { params }) {
  const { error } = await requirePermission("quotations");
  if (error) return error;
  const body = await req.json();

  if (body.status && !["Draft", "Sent", "Rejected"].includes(body.status)) {
    return NextResponse.json({ error: "Use the approve endpoint to approve a quotation." }, { status: 400 });
  }

  const rows = await sql`
    update quotations set status = ${body.status} where id = ${params.id} and status != 'Approved' returning *
  `;
  if (!rows[0]) {
    return NextResponse.json({ error: "Quotation not found, or it's already approved and can't be changed." }, { status: 400 });
  }
  return NextResponse.json(camelize(rows[0]));
}

export async function DELETE(req, { params }) {
  const { error } = await requirePermission("quotations");
  if (error) return error;
  const [existing] = await sql`select status from quotations where id = ${params.id}`;
  if (existing?.status === "Approved") {
    return NextResponse.json({ error: "An approved quotation can't be deleted — it's now a real sale." }, { status: 400 });
  }
  await sql`delete from quotations where id = ${params.id}`;
  return NextResponse.json({ ok: true });
}

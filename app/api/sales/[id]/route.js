import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { camelize } from "../../../../lib/serialize";
import { requirePermission } from "../../../../lib/apiAuth";

export async function PATCH(req, { params }) {
  const { error } = await requirePermission("sales");
  if (error) return error;
  const body = await req.json();
  const rows = await sql`
    update sales set receipt_sent = ${!!body.receiptSent} where id = ${params.id} returning *
  `;
  return NextResponse.json(camelize(rows[0]));
}

export async function DELETE(req, { params }) {
  const { error } = await requirePermission("sales");
  if (error) return error;
  await sql.begin(async (tx) => {
    const [sale] = await tx`select * from sales where id = ${params.id}`;
    if (!sale) return;
    await tx`update products set stock = stock + ${sale.qty} where id = ${sale.product_id}`;
    await tx`delete from sales where id = ${params.id}`;
  });
  return NextResponse.json({ ok: true });
}

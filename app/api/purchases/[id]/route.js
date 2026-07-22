import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { requirePermission } from "../../../../lib/apiAuth";

export async function DELETE(req, { params }) {
  const { error } = await requirePermission("purchases");
  if (error) return error;
  await sql.begin(async (tx) => {
    const [purchase] = await tx`select * from purchases where id = ${params.id}`;
    if (!purchase) return;
    await tx`update products set stock = stock - ${purchase.qty} where id = ${purchase.product_id}`;
    await tx`delete from purchases where id = ${params.id}`;
  });
  return NextResponse.json({ ok: true });
}

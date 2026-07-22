import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from purchases order by date desc, created_at desc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("purchases");
  if (error) return error;
  const body = await req.json();
  const { date, supplierId, productId, qty, unitCost, paid, amountPaid } = body;
  if (!productId || !supplierId || !qty || qty <= 0) {
    return NextResponse.json({ error: "Supplier, product and a valid quantity are required." }, { status: 400 });
  }

  try {
    const result = await sql.begin(async (tx) => {
      const total = Number(qty) * Number(unitCost);
      const paidAmount = paid ? total : Number(amountPaid || 0);
      const [purchase] = await tx`
        insert into purchases (date, supplier_id, product_id, qty, unit_cost, total, amount_paid, outstanding)
        values (${date}, ${supplierId}, ${productId}, ${qty}, ${unitCost}, ${total}, ${paidAmount}, ${total - paidAmount})
        returning *
      `;
      await tx`update products set stock = stock + ${qty} where id = ${productId}`;
      return purchase;
    });
    return NextResponse.json(camelize(result));
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not record purchase." }, { status: 400 });
  }
}

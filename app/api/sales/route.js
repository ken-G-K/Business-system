import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from sales order by date desc, created_at desc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("sales");
  if (error) return error;
  const body = await req.json();

  const { date, branchId, productId, qty, unitPrice, paymentStatus, amountPaid, customerId, customerPhone, salespersonId, notes } = body;
  if (!productId || !branchId || !qty || qty <= 0) {
    return NextResponse.json({ error: "Branch, product and a valid quantity are required." }, { status: 400 });
  }

  try {
    const result = await sql.begin(async (tx) => {
      const [product] = await tx`select * from products where id = ${productId} for update`;
      if (!product) throw new Error("Product not found.");
      if (product.stock < qty) throw new Error(`Only ${product.stock} units of ${product.name} in stock.`);

      const total = Number(qty) * Number(unitPrice);
      const costTotal = Number(qty) * Number(product.cost_price);
      const profit = total - costTotal;
      const paid = Number(amountPaid ?? (paymentStatus === "Paid" ? total : paymentStatus === "Not Paid" ? 0 : amountPaid || 0));
      const outstanding = total - paid;

      const [sale] = await tx`
        insert into sales (date, branch_id, product_id, qty, unit_price, cost_price, total, cost_total, profit,
          payment_status, amount_paid, outstanding, customer_id, customer_phone, salesperson_id, notes)
        values (${date}, ${branchId}, ${productId}, ${qty}, ${unitPrice}, ${product.cost_price}, ${total}, ${costTotal}, ${profit},
          ${paymentStatus}, ${paid}, ${outstanding}, ${customerId || null}, ${customerPhone || null}, ${salespersonId || null}, ${notes || null})
        returning *
      `;

      await tx`update products set stock = stock - ${qty} where id = ${productId}`;
      return sale;
    });

    return NextResponse.json(camelize(result));
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not record sale." }, { status: 400 });
  }
}

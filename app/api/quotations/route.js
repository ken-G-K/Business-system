import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";
import { fetchQuotationWithItems } from "../../../lib/quotationHelpers";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`
    select
      q.*,
      coalesce(
        json_agg(
          json_build_object('id', qi.id, 'productId', qi.product_id, 'qty', qi.qty, 'unitPrice', qi.unit_price)
          order by qi.id
        ) filter (where qi.id is not null),
        '[]'
      ) as items
    from quotations q
    left join quotation_items qi on qi.quotation_id = q.id
    group by q.id
    order by q.created_at desc
  `;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("quotations");
  if (error) return error;
  const body = await req.json();
  const { date, branchId, customerId, customerPhone, notes, items } = body;

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Add at least one item to the quotation." }, { status: 400 });
  }
  for (const item of items) {
    if (!item.productId || !item.qty || Number(item.qty) <= 0) {
      return NextResponse.json({ error: "Every item needs a product and a valid quantity." }, { status: 400 });
    }
  }

  try {
    let quotationId;
    await sql.begin(async (tx) => {
      const [quotation] = await tx`
        insert into quotations (date, branch_id, customer_id, customer_phone, notes, status)
        values (${date}, ${branchId || null}, ${customerId || null}, ${customerPhone || null}, ${notes || null}, 'Sent')
        returning *
      `;
      quotationId = quotation.id;
      for (const item of items) {
        await tx`
          insert into quotation_items (quotation_id, product_id, qty, unit_price)
          values (${quotationId}, ${item.productId}, ${item.qty}, ${item.unitPrice})
        `;
      }
    });
    const full = await fetchQuotationWithItems(quotationId);
    return NextResponse.json(camelize(full));
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not create quotation." }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { camelize } from "../../../../lib/serialize";
import { requirePermission } from "../../../../lib/apiAuth";
import { fetchQuotationWithItems } from "../../../../lib/quotationHelpers";

export async function PATCH(req, { params }) {
  const { error } = await requirePermission("quotations");
  if (error) return error;
  const body = await req.json();

  const [existing] = await sql`select status from quotations where id = ${params.id}`;
  if (!existing) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  if (existing.status === "Approved") {
    return NextResponse.json({ error: "An approved quotation is now a real sale and can't be edited." }, { status: 400 });
  }

  // Status-only change (e.g. marking Sent or Rejected).
  if (body.status && !body.items) {
    if (!["Draft", "Sent", "Rejected"].includes(body.status)) {
      return NextResponse.json({ error: "Use the approve endpoint to approve a quotation." }, { status: 400 });
    }
    await sql`update quotations set status = ${body.status} where id = ${params.id}`;
    const full = await fetchQuotationWithItems(params.id);
    return NextResponse.json(camelize(full));
  }

  // Full edit: header fields + replace all line items.
  if (Array.isArray(body.items)) {
    if (body.items.length === 0) {
      return NextResponse.json({ error: "A quotation needs at least one item." }, { status: 400 });
    }
    for (const item of body.items) {
      if (!item.productId || !item.qty || Number(item.qty) <= 0) {
        return NextResponse.json({ error: "Every item needs a product and a valid quantity." }, { status: 400 });
      }
    }
    try {
      await sql.begin(async (tx) => {
        await tx`
          update quotations set
            date = ${body.date}, branch_id = ${body.branchId || null}, customer_id = ${body.customerId || null},
            customer_phone = ${body.customerPhone || null}, notes = ${body.notes || null}
          where id = ${params.id}
        `;
        await tx`delete from quotation_items where quotation_id = ${params.id}`;
        for (const item of body.items) {
          await tx`
            insert into quotation_items (quotation_id, product_id, qty, unit_price)
            values (${params.id}, ${item.productId}, ${item.qty}, ${item.unitPrice})
          `;
        }
      });
      const full = await fetchQuotationWithItems(params.id);
      return NextResponse.json(camelize(full));
    } catch (e) {
      return NextResponse.json({ error: e.message || "Could not update quotation." }, { status: 400 });
    }
  }

  return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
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

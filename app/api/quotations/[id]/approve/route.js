import { NextResponse } from "next/server";
import { sql } from "../../../../../lib/db";
import { camelize } from "../../../../../lib/serialize";
import { requirePermission } from "../../../../../lib/apiAuth";

export async function POST(req, { params }) {
  const { error, user } = await requirePermission("quotations");
  if (error) return error;
  const body = await req.json();
  const paymentStatus = body.paymentStatus || "Paid";
  const totalPaidInput = Number(body.amountPaid || 0);

  try {
    const result = await sql.begin(async (tx) => {
      const [quotation] = await tx`select * from quotations where id = ${params.id} for update`;
      if (!quotation) throw new Error("Quotation not found.");
      if (quotation.status === "Approved") throw new Error("This quotation has already been approved.");
      if (quotation.status === "Rejected") throw new Error("This quotation was rejected — create a new one instead.");

      const items = await tx`select * from quotation_items where quotation_id = ${quotation.id} order by id`;
      if (items.length === 0) throw new Error("This quotation has no items.");

      const products = {};
      for (const item of items) {
        const [p] = await tx`select * from products where id = ${item.product_id} for update`;
        if (!p) throw new Error("A product on this quotation no longer exists.");
        if (p.stock < item.qty) throw new Error(`Only ${p.stock} units of ${p.name} in stock.`);
        products[item.product_id] = p;
      }

      const grandTotal = items.reduce((s, it) => s + Number(it.qty) * Number(it.unit_price), 0);

      const invoiceIdRows = await tx`select gen_random_uuid() as id`;
      const invoiceId = invoiceIdRows[0].id;

      let remainingPaid = paymentStatus === "Paid" ? grandTotal : paymentStatus === "Not Paid" ? 0 : totalPaidInput;
      const createdSales = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const product = products[item.product_id];
        const itemTotal = Number(item.qty) * Number(item.unit_price);
        const costTotal = Number(item.qty) * Number(product.cost_price);

        let itemPaid;
        if (paymentStatus === "Paid") itemPaid = itemTotal;
        else if (paymentStatus === "Not Paid") itemPaid = 0;
        else if (i === items.length - 1) itemPaid = Math.max(0, Math.round(remainingPaid * 100) / 100);
        else {
          itemPaid = Math.round(((itemTotal / grandTotal) * totalPaidInput) * 100) / 100;
          remainingPaid -= itemPaid;
        }

        const [sale] = await tx`
          insert into sales (date, branch_id, product_id, qty, unit_price, cost_price, total, cost_total, profit,
            payment_status, amount_paid, outstanding, customer_id, customer_phone, salesperson_id, notes, invoice_id, quotation_id)
          values (${quotation.date}, ${quotation.branch_id}, ${item.product_id}, ${item.qty}, ${item.unit_price}, ${product.cost_price},
            ${itemTotal}, ${costTotal}, ${itemTotal - costTotal}, ${paymentStatus}, ${itemPaid}, ${itemTotal - itemPaid},
            ${quotation.customer_id}, ${quotation.customer_phone}, ${user.id}, ${quotation.notes}, ${invoiceId}, ${quotation.id})
          returning *
        `;
        await tx`update products set stock = stock - ${item.qty} where id = ${item.product_id}`;
        createdSales.push(sale);
      }

      const [updatedQuotation] = await tx`
        update quotations set status = 'Approved', invoice_id = ${invoiceId} where id = ${quotation.id} returning *
      `;

      return { quotation: updatedQuotation, sales: createdSales, invoiceId };
    });

    return NextResponse.json(camelize(result));
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not approve quotation." }, { status: 400 });
  }
}

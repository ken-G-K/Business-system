import { NextResponse } from "next/server";
import { sql } from "../../../../../lib/db";
import { camelize } from "../../../../../lib/serialize";
import { requirePermission } from "../../../../../lib/apiAuth";
import { fetchQuotationWithItems } from "../../../../../lib/quotationHelpers";

// Approving a quotation turns it into real, stock-committed sales — one row
// per line item, all sharing one invoice_id. No payment is collected here;
// that only happens later, after the order is confirmed as an invoice.
export async function POST(req, { params }) {
  const { error, user } = await requirePermission("quotations");
  if (error) return error;

  try {
    const result = await sql.begin(async (tx) => {
      const [quotation] = await tx`select * from quotations where id = ${params.id} for update`;
      if (!quotation) throw new Error("Quotation not found.");
      if (quotation.status === "Approved") throw new Error("This quotation has already been approved.");
      if (quotation.status === "Rejected") throw new Error("This quotation was rejected — edit it or create a new one instead.");

      const items = await tx`select * from quotation_items where quotation_id = ${quotation.id} order by id`;
      if (items.length === 0) throw new Error("This quotation has no items.");

      const invoiceIdRows = await tx`select gen_random_uuid() as id`;
      const invoiceId = invoiceIdRows[0].id;
      const createdSales = [];

      for (const item of items) {
        const [product] = await tx`select * from products where id = ${item.product_id} for update`;
        if (!product) throw new Error("A product on this quotation no longer exists.");
        if (product.stock < item.qty) throw new Error(`Only ${product.stock} units of ${product.name} in stock.`);

        const itemTotal = Number(item.qty) * Number(item.unit_price);
        const costTotal = Number(item.qty) * Number(product.cost_price);

        const [sale] = await tx`
          insert into sales (date, branch_id, product_id, qty, unit_price, cost_price, total, cost_total, profit,
            payment_status, amount_paid, outstanding, customer_id, customer_phone, salesperson_id, notes, invoice_id, quotation_id, invoiced)
          values (${quotation.date}, ${quotation.branch_id}, ${item.product_id}, ${item.qty}, ${item.unit_price}, ${product.cost_price},
            ${itemTotal}, ${costTotal}, ${itemTotal - costTotal}, 'Not Paid', 0, ${itemTotal},
            ${quotation.customer_id}, ${quotation.customer_phone}, ${user.id}, ${quotation.notes}, ${invoiceId}, ${quotation.id}, false)
          returning *
        `;
        await tx`update products set stock = stock - ${item.qty} where id = ${item.product_id}`;
        createdSales.push(sale);
      }

      await tx`update quotations set status = 'Approved', invoice_id = ${invoiceId} where id = ${quotation.id}`;

      return { sales: createdSales, invoiceId };
    });

    const fullQuotation = await fetchQuotationWithItems(params.id);
    return NextResponse.json({ quotation: camelize(fullQuotation), sales: camelize(result.sales), invoiceId: result.invoiceId });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not approve quotation." }, { status: 400 });
  }
}

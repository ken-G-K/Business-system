import { NextResponse } from "next/server";
import { sql } from "../../../../../lib/db";
import { camelize } from "../../../../../lib/serialize";
import { requirePermission } from "../../../../../lib/apiAuth";

export async function GET(req, { params }) {
  const { error } = await requirePermission("sales");
  if (error) return error;
  const rows = await sql`select * from payments where invoice_id = ${params.invoiceId} order by date desc, created_at desc`;
  return NextResponse.json(camelize(rows));
}

function paymentStatusFor(total, paid) {
  if (paid <= 0) return "Not Paid";
  if (paid >= total - 0.005) return "Paid";
  return "Partly Paid";
}

export async function POST(req, { params }) {
  const { error } = await requirePermission("sales");
  if (error) return error;
  const body = await req.json();
  const amount = Number(body.amount);
  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Enter a valid payment amount." }, { status: 400 });
  }

  try {
    const result = await sql.begin(async (tx) => {
      const rows = await tx`
        select * from sales where invoice_id = ${params.invoiceId} order by created_at asc for update
      `;
      if (rows.length === 0) throw new Error("No sale found for this invoice.");
      if (!rows[0].invoiced) throw new Error("Confirm this as an invoice before recording a payment.");

      const totalOutstanding = rows.reduce((s, r) => s + Number(r.outstanding), 0);
      if (amount > totalOutstanding + 0.01) {
        throw new Error(`That's more than the balance due (${totalOutstanding.toFixed(2)}).`);
      }

      // Apply the payment first-in-first-out across line items.
      let remaining = amount;
      const updatedSales = [];
      for (const row of rows) {
        const rowOutstanding = Number(row.outstanding);
        if (remaining <= 0 || rowOutstanding <= 0) {
          updatedSales.push(row);
          continue;
        }
        const applied = Math.min(remaining, rowOutstanding);
        const newPaid = Number(row.amount_paid) + applied;
        const newOutstanding = Number(row.total) - newPaid;
        const newStatus = paymentStatusFor(Number(row.total), newPaid);
        const [updated] = await tx`
          update sales set amount_paid = ${newPaid}, outstanding = ${newOutstanding}, payment_status = ${newStatus}
          where id = ${row.id}
          returning *
        `;
        updatedSales.push(updated);
        remaining -= applied;
      }

      const [payment] = await tx`
        insert into payments (invoice_id, date, amount, method, notes)
        values (${params.invoiceId}, ${body.date}, ${amount}, ${body.method || null}, ${body.notes || null})
        returning *
      `;

      return { sales: updatedSales, payment };
    });

    return NextResponse.json(camelize(result));
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not record payment." }, { status: 400 });
  }
}

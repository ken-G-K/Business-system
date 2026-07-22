import { NextResponse } from "next/server";
import { sql } from "../../../../../lib/db";
import { camelize } from "../../../../../lib/serialize";
import { requirePermission } from "../../../../../lib/apiAuth";

export async function POST(req, { params }) {
  const { error } = await requirePermission("sales");
  if (error) return error;

  const existing = await sql`select id, invoiced from sales where invoice_id = ${params.invoiceId}`;
  if (existing.length === 0) {
    return NextResponse.json({ error: "No sale found for this invoice." }, { status: 404 });
  }
  if (existing[0].invoiced) {
    return NextResponse.json({ error: "This is already an invoice." }, { status: 400 });
  }

  const rows = await sql`
    update sales set invoiced = true, invoiced_at = now()
    where invoice_id = ${params.invoiceId}
    returning *
  `;
  return NextResponse.json(camelize(rows));
}

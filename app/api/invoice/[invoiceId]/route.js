import { NextResponse } from "next/server";
import { sql } from "../../../../lib/db";
import { camelize } from "../../../../lib/serialize";
import { requireUser } from "../../../../lib/apiAuth";

export async function GET(req, { params }) {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from sales where invoice_id = ${params.invoiceId} order by created_at asc`;
  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }
  return NextResponse.json(camelize(rows));
}

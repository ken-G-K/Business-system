import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from products order by name asc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("setup");
  if (error) return error;
  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });

  const rows = await sql`
    insert into products (name, category, cost_price, selling_price, stock, reorder_level)
    values (${body.name}, ${body.category || "General"}, ${body.costPrice || 0}, ${body.sellingPrice || 0}, ${body.stock || 0}, ${body.reorderLevel || 0})
    returning *
  `;
  return NextResponse.json(camelize(rows[0]));
}

import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from expenses order by date desc, created_at desc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("expenses");
  if (error) return error;
  const body = await req.json();
  if (!body.amount || Number(body.amount) <= 0) {
    return NextResponse.json({ error: "A valid amount is required." }, { status: 400 });
  }
  const rows = await sql`
    insert into expenses (date, branch_id, category, amount, notes)
    values (${body.date}, ${body.branchId || null}, ${body.category}, ${body.amount}, ${body.notes || null})
    returning *
  `;
  return NextResponse.json(camelize(rows[0]));
}

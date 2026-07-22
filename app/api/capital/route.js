import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from capital_entries order by date desc, created_at desc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("capital");
  if (error) return error;
  const body = await req.json();
  if (!body.date || !body.type || !body.amount || Number(body.amount) <= 0) {
    return NextResponse.json({ error: "Date, type and a valid amount are required." }, { status: 400 });
  }
  if (!["contribution", "drawing"].includes(body.type)) {
    return NextResponse.json({ error: "Type must be contribution or drawing." }, { status: 400 });
  }
  const rows = await sql`
    insert into capital_entries (date, type, amount, notes)
    values (${body.date}, ${body.type}, ${body.amount}, ${body.notes || null})
    returning *
  `;
  return NextResponse.json(camelize(rows[0]));
}

import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser, requirePermission } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select * from customers order by name asc`;
  return NextResponse.json(camelize(rows));
}

export async function POST(req) {
  const { error } = await requirePermission("setup");
  if (error) return error;
  const body = await req.json();
  if (!body.name) return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
  const rows = await sql`insert into customers (name, phone) values (${body.name}, ${body.phone || null}) returning *`;
  return NextResponse.json(camelize(rows[0]));
}

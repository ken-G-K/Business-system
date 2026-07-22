import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireUser } from "../../../lib/apiAuth";

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;
  const rows = await sql`select id, name from users order by name asc`;
  return NextResponse.json(camelize(rows));
}

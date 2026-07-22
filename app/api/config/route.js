import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireAdmin } from "../../../lib/apiAuth";

export async function PATCH(req) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const rows = await sql`
    update config set business_name = ${body.businessName} where id = 1 returning *
  `;
  return NextResponse.json(camelize(rows[0]));
}

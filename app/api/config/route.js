import { NextResponse } from "next/server";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";
import { requireAdmin } from "../../../lib/apiAuth";

const VALID_THEMES = ["ledger", "ocean", "sunset", "orchid", "slate"];

export async function PATCH(req) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();

  if (body.businessName !== undefined) {
    await sql`update config set business_name = ${body.businessName} where id = 1`;
  }
  if (body.theme !== undefined) {
    if (!VALID_THEMES.includes(body.theme)) {
      return NextResponse.json({ error: "Unknown theme." }, { status: 400 });
    }
    await sql`update config set theme = ${body.theme} where id = 1`;
  }

  const rows = await sql`select * from config where id = 1`;
  return NextResponse.json(camelize(rows[0]));
}

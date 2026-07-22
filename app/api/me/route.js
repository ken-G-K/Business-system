import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/currentUser";
import { sql } from "../../../lib/db";
import { camelize } from "../../../lib/serialize";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null });

  const config = camelize((await sql`select * from config where id = 1`)[0]);
  return NextResponse.json({ user, config });
}

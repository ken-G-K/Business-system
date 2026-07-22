import { sql } from "./db";
import { getSessionPayload } from "./auth";
import { camelize } from "./serialize";

export async function getCurrentUser() {
  const payload = await getSessionPayload();
  if (!payload?.userId) return null;
  const rows = await sql`
    select id, name, username, email, is_admin, permissions, branch_id, created_at
    from users where id = ${payload.userId}
  `;
  if (!rows[0]) return null;
  return camelize(rows[0]);
}

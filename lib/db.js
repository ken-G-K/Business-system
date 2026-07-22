import postgres from "postgres";

// Reuse a single connection across hot reloads / serverless invocations.
const globalForDb = globalThis;

export const sql =
  globalForDb.__sql ||
  postgres(process.env.DATABASE_URL, {
    ssl: process.env.DATABASE_SSL === "false" ? false : "require",
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__sql = sql;
}

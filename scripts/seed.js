// Run once after the schema has been applied:  npm run seed
// Creates your first admin login and a couple of sample products/branch so
// the app isn't a completely blank slate.

const postgres = require("postgres");
const bcrypt = require("bcryptjs");

const ADMIN_NAME = process.env.ADMIN_NAME || "Owner";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "owner";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "changeme123";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || null;

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Add it to .env.local first.");
    process.exit(1);
  }

  const sql = postgres(process.env.DATABASE_URL, {
    ssl: process.env.DATABASE_SSL === "false" ? false : "require",
  });

  const existing = await sql`select id from users where username = ${ADMIN_USERNAME}`;
  if (existing.length) {
    console.log(`A user with username "${ADMIN_USERNAME}" already exists — skipping admin creation.`);
  } else {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await sql`
      insert into users (name, username, email, password_hash, is_admin, permissions)
      values (${ADMIN_NAME}, ${ADMIN_USERNAME}, ${ADMIN_EMAIL}, ${passwordHash}, true, '{}')
    `;
    console.log(`Created admin login → username: "${ADMIN_USERNAME}"  password: "${ADMIN_PASSWORD}"`);
    if (!ADMIN_EMAIL) {
      console.log('No ADMIN_EMAIL set — add one later under "My Account" so you can use "Forgot password" if needed.');
    }
    console.log("Sign in and change this password immediately under My Account.");
  }

  const branchCount = await sql`select count(*)::int from branches`;
  if (branchCount[0].count === 0) {
    await sql`insert into branches (name) values ('Main Branch')`;
    console.log("Created a default branch: Main Branch");
  }

  const productCount = await sql`select count(*)::int from products`;
  if (productCount[0].count === 0) {
    await sql`
      insert into products (name, category, cost_price, selling_price, stock, reorder_level) values
      ('Sugar 2kg', 'Groceries', 220, 260, 40, 10),
      ('Rice 5kg', 'Groceries', 550, 650, 25, 8),
      ('Cooking Oil 1L', 'Groceries', 280, 330, 30, 10),
      ('Maize Flour 2kg', 'Groceries', 150, 180, 50, 15)
    `;
    console.log("Added a few sample products — edit or remove these under Setup.");
  }

  await sql.end();
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

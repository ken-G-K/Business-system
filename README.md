# Business Reporting System

A retail business system: Sales (with WhatsApp receipts), Purchases, Inventory,
Expenses, Debtors/Aging/Statements, Creditors, P&L, Cash Flow, and analysis
reports — with individual staff logins and per-person page permissions.

---

## 1. What you need before you start

- A free [Vercel](https://vercel.com) account (to host the app)
- A free [Neon](https://neon.tech) account (for the Postgres database) —
  Railway or Supabase also work fine, the steps are nearly identical
- A [GitHub](https://github.com) account (Vercel deploys from a GitHub repo)
- Node.js installed on your computer, **or** you can do everything from the
  GitHub website + Vercel dashboard without installing anything locally

---

## 2. Create the database

1. Go to [neon.tech](https://neon.tech) → sign up → **Create a project**.
2. Once created, go to the project's **Dashboard** and copy the **Connection
   string** (it looks like `postgres://user:pass@ep-xxxx.neon.tech/neondb`).
3. Open the **SQL Editor** in Neon, paste in the entire contents of
   `schema.sql` from this project, and click **Run**. This creates all the
   tables.

## 3. Push this code to GitHub

1. Create a new empty repository on GitHub (e.g. `business-system`).
2. From this project's folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/business-system.git
   git push -u origin main
   ```
   (`node_modules`, `.next`, and `.env.local` are already excluded via `.gitignore`.)

## 4. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo
   you just created.
2. Before clicking Deploy, open **Environment Variables** and add:
   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon connection string from step 2 |
   | `SESSION_SECRET` | a long random string — generate one by running `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` on your computer |
3. Click **Deploy**. After a minute or two you'll get a live URL like
   `https://business-system-yourname.vercel.app`.

## 5. Create your first admin login

You need to run the seed script once, from your own computer, pointed at the
live database:

1. On your computer, in this project folder, create a file named `.env.local`
   (copy `.env.example` and fill in your real `DATABASE_URL`, plus your
   preferred `ADMIN_USERNAME` / `ADMIN_PASSWORD`).
2. Run:
   ```bash
   npm install
   npm run seed
   ```
3. This creates your admin account and a couple of sample products/branch so
   the app isn't empty on first login.

## 6. Log in and set things up

1. Open your Vercel URL, sign in with the admin username/password from step 5.
2. **Change your password immediately** — go to **Staff & Permissions** → find
   your account → **Edit** → set a new password.
3. Go to **Setup** to add your real products, branches, customers and
   suppliers (or edit/remove the sample ones).
4. Go to **Staff & Permissions** to create a login for each staff member and
   tick exactly which pages they should see (e.g. a cashier might only get
   **Sales** and **Inventory**, while you as the owner get everything).

Every teammate now signs in at the same URL with their own username and
password, and only sees the pages you've allowed them.

---

## 7. Turn on "Forgot password" (optional but recommended)

Password reset emails need an email-sending service. This project uses
[Resend](https://resend.com) — free for up to 3,000 emails/month, no credit
card needed to start.

1. Go to [resend.com](https://resend.com) → sign up.
2. For the fastest start, you can send from Resend's shared test address
   without any setup: use `onboarding@resend.dev` as your `EMAIL_FROM`. This
   works immediately but looks less professional and has tighter limits —
   fine while you're testing.
3. For real use, go to **Domains** in Resend, add your own domain (e.g.
   `yourbusiness.com`), and follow their instructions to add a couple of DNS
   records at your domain registrar. Once verified (usually a few minutes to
   a few hours), you can send from an address like `receipts@yourbusiness.com`.
4. Go to **API Keys** in Resend → **Create API Key** → copy it.
5. In Vercel: **Project → Settings → Environment Variables**, add:
   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | the key you just copied |
   | `EMAIL_FROM` | e.g. `Business System <receipts@yourbusiness.com>` (or the test address from step 2) |
   | `APP_URL` | your live Vercel URL, e.g. `https://business-system-yourname.vercel.app` |
6. Redeploy (Vercel → Deployments → **Redeploy** on the latest one, so the
   new environment variables take effect).
7. Each staff member needs an email on file for this to work — as admin, add
   it when you create their login, or they can add it themselves under
   **My Account** once they're signed in.
8. Test it: go to your login page → **Forgot password?** → enter your
   username → check your inbox.

If you skip this step entirely, "Forgot password" will simply fail silently
for anyone without an email set — as admin you can still always reset
anyone's password directly from **Staff & Permissions** without email being
configured at all.

---

## 8. If you already deployed before this feature existed

Run the extra migration once against your existing database (Neon SQL editor,
paste and run):

```sql
-- contents of migrations/001_password_reset.sql
```

Then redeploy the updated code as normal.

---



- **Admin accounts** always see every page, plus the **Staff & Permissions**
  page to manage everyone else.
- **Regular staff accounts** only see the pages ticked for them. The sidebar
  itself only shows what they're allowed to see, and each page also checks
  permission directly if someone tries to visit a URL they weren't given.
- You can change anyone's permissions or reset their password at any time
  from **Staff & Permissions** — no need to redeploy anything.

## A note on security scope

This is a real login system — passwords are hashed (never stored in plain
text), sessions are signed cookies, and every write action checks the
signed-in user's permissions server-side. What it does **not** include: two-factor
auth, password-reset emails, or audit logging. For a small business's internal
system this is a solid, honest level of security; if you ever handle highly
sensitive data or a larger team, those would be worth adding.

## Updating the app later

Change the code, commit, and `git push` — Vercel redeploys automatically on
every push to `main`. The database is separate from the app, so your data is
untouched by deploys.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and SESSION_SECRET
npm run dev                  # http://localhost:3000
```

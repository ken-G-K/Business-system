import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/currentUser";
import { sql } from "../../lib/db";
import { camelize } from "../../lib/serialize";
import { DataProvider } from "../../components/DataContext";
import Shell from "../../components/Shell";

export default async function AppLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const config = camelize((await sql`select * from config where id = 1`)[0]);

  return (
    <DataProvider user={user} config={config}>
      <Shell>{children}</Shell>
    </DataProvider>
  );
}

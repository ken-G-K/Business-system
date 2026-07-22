import { NextResponse } from "next/server";
import { getCurrentUser } from "./currentUser";
import { canAccess } from "./permissions";

// Returns { user } or a NextResponse to short-circuit the handler with.
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  return { user };
}

export async function requirePermission(moduleId) {
  const { user, error } = await requireUser();
  if (error) return { error };
  if (!canAccess(user, moduleId)) {
    return { error: NextResponse.json({ error: "You don't have access to this." }, { status: 403 }) };
  }
  return { user };
}

export async function requireAdmin() {
  const { user, error } = await requireUser();
  if (error) return { error };
  if (!user.isAdmin) {
    return { error: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  }
  return { user };
}

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import type { User } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { forbidden, unauthorized } from "@/lib/api";

/**
 * Server-side authorization helpers.
 *
 * Session tokens carry role/status for cheap edge redirects, but every
 * sensitive page and API re-reads the user from the database — so disabling
 * a user takes effect immediately, even with an unexpired JWT.
 */

export async function getSessionUser(): Promise<User | null> {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return null;

  const user = await db.user.findUnique({ where: { id } });
  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

export async function getApiUser(): Promise<User | null> {
  return getSessionUser();
}

/** Page-level guard for any signed-in page. */
export async function requirePageUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login?error=signin_required");
  return user;
}

/** Page-level guard for admin pages. */
export async function requirePageAdmin(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login?error=signin_required");
  if (user.role !== "ADMIN") redirect("/?error=forbidden");
  return user;
}

/**
 * API guard — returns either the user or a ready-to-return 401/403 Response.
 * Usage: `const guard = await requireApiUser(); if (guard instanceof Response) return guard;`
 */
export async function requireApiUser(): Promise<User | Response> {
  const user = await getApiUser();
  if (!user) return unauthorized();
  return user;
}

export async function requireApiAdmin(): Promise<User | Response> {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  return user;
}

export function isResponse(value: unknown): value is Response {
  return value instanceof Response;
}

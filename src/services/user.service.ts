import { randomBytes } from "crypto";
import { compare, hash } from "bcryptjs";
import { db } from "@/lib/db";
import { inviteCreateSchema, userUpdateSchema } from "@/lib/validations/user";
import { registerSchema } from "@/lib/validations/auth";
import { parseBody } from "@/services/movie.service";
import { ValidationError, NotFoundError } from "@/services/movie.service";

/**
 * User & invitation service.
 *
 * - The ONLY way to create accounts is an admin-generated invite token
 *   (no public signup). Invite tokens are single-use and expire.
 * - Invites always create USER accounts. Assigning ADMIN is a deliberate
 *   act by an existing ADMIN (or the bootstrap script), never an input
 *   a client can control.
 * - Disabled users are rejected at login and on every server-side request.
 */

export async function adminCreateInvite(adminId: string, body: unknown) {
  const parsed = parseBody(inviteCreateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);

  const expiresAt = new Date(Date.now() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000);
  const invite = await db.invite.create({
    data: {
      token: randomBytes(32).toString("hex"),
      email: parsed.data.email ?? null,
      role: "USER", // hard-coded: invites never mint admins
      expiresAt,
      createdById: adminId,
    },
  });
  return invite;
}

export async function adminListInvites() {
  return db.invite.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      createdBy: { select: { email: true, name: true } },
      usedBy: { select: { email: true, name: true } },
    },
  });
}

export async function adminDeleteInvite(id: string) {
  await db.invite.delete({ where: { id } });
}

export async function adminListUsers() {
  return db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { favorites: true, watchProgress: true } },
    },
  });
}

export async function adminUpdateUser(id: string, actingAdminId: string, body: unknown) {
  const parsed = parseBody(userUpdateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);

  const user = await db.user.findUnique({ where: { id } });
  if (!user) throw new NotFoundError("User not found.");

  // Guardrails so an admin cannot lock themselves out.
  if (id === actingAdminId) {
    if (parsed.data.status === "DISABLED") {
      throw new ValidationError("You cannot disable your own account.");
    }
    if (parsed.data.role === "USER") {
      throw new ValidationError("You cannot demote your own admin account.");
    }
  }

  return db.user.update({
    where: { id },
    data: {
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
    },
    select: { id: true, email: true, name: true, role: true, status: true },
  });
}

export async function adminDeleteUser(id: string, actingAdminId: string) {
  if (id === actingAdminId) {
    throw new ValidationError("You cannot delete your own account while signed in.");
  }
  const user = await db.user.findUnique({ where: { id } });
  if (!user) throw new NotFoundError("User not found.");
  await db.user.delete({ where: { id } });
}

export type RegisterResult = { id: string; email: string; name: string; role: string };

export async function registerWithInvite(body: unknown): Promise<RegisterResult> {
  const parsed = parseBody(registerSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const input = parsed.data;

  const invite = await db.invite.findUnique({ where: { token: input.token } });
  if (!invite || invite.usedAt) {
    throw new ValidationError("This invitation is invalid or has already been used.");
  }
  if (invite.expiresAt < new Date()) {
    throw new ValidationError("This invitation has expired. Ask the administrator for a new one.");
  }
  if (invite.email && invite.email !== input.email) {
    throw new ValidationError("This invitation is locked to a different email address.");
  }

  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new ValidationError("An account with this email already exists. Sign in instead.");
  }

  const passwordHash = await hash(input.password, 12);
  const user = await db.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      role: "USER", // forced — never taken from the invite payload
      status: "ACTIVE",
      emailVerified: new Date(),
    },
  });

  await db.invite.update({
    where: { id: invite.id },
    data: { usedAt: new Date(), usedById: user.id },
  });

  return { id: user.id, email: user.email, name: user.name ?? "", role: user.role };
}

export async function getAdminStats() {
  const [totalUsers, activeUsers, totalMovies, totalSeries, published, drafts, assets, readyAssets, pendingInvites, recentContent, recentUsers] =
    await Promise.all([
      db.user.count(),
      db.user.count({ where: { status: "ACTIVE" } }),
      db.content.count({ where: { type: "MOVIE" } }),
      db.content.count({ where: { type: "SERIES" } }),
      db.content.count({ where: { status: "PUBLISHED" } }),
      db.content.count({ where: { status: "DRAFT" } }),
      db.videoAsset.count(),
      db.videoAsset.count({ where: { status: "READY" } }),
      db.invite.count({ where: { usedAt: null, expiresAt: { gt: new Date() } } }),
      db.content.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          createdAt: true,
          posterUrl: true,
          _count: { select: { videoAssets: true } },
        },
      }),
      db.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      }),
    ]);

  return {
    totalUsers,
    activeUsers,
    totalMovies,
    totalSeries,
    published,
    drafts,
    assets,
    readyAssets,
    pendingInvites,
    recentContent,
    recentUsers,
  };
}

// Exported for tests / bootstrap verification.
export const verifyPassword = compare;

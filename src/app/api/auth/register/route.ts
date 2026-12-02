import { db } from "@/lib/db";
import { ok, fail, handleRoute } from "@/lib/api";
import { registerWithInvite } from "@/services/user.service";
import { REGISTER_RATE_LIMIT, clientIpFrom, rateLimit } from "@/lib/rate-limit";
import { ValidationError } from "@/services/movie.service";
import { z } from "zod";

/**
 * POST /api/auth/register — redeem an invitation and create the account.
 * No public signup: a valid, unused, unexpired invite token is required.
 * Rate limited per IP; the new account is always a USER.
 */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const ip = clientIpFrom(req.headers);
    if (!rateLimit(`register:${ip}`, REGISTER_RATE_LIMIT).allowed) {
      return fail("Too many attempts. Please try again later.", 429);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid request body.");
    }

    try {
      const user = await registerWithInvite(body);
      return ok({ id: user.id, email: user.email, name: user.name, role: user.role });
    } catch (e) {
      if (e instanceof ValidationError) return fail(e.message, 400);
      throw e;
    }
  });
}

const tokenQuerySchema = z.object({ token: z.string().min(16) });

/**
 * GET /api/auth/register?token=... — pre-validate an invite before showing
 * the registration form (no secrets returned).
 */
export async function GET(req: Request) {
  return handleRoute(async () => {
    const token = new URL(req.url).searchParams.get("token") ?? "";
    const parsed = tokenQuerySchema.safeParse({ token });
    if (!parsed.success) return ok({ valid: false as const, email: null });

    const invite = await db.invite.findUnique({ where: { token: parsed.data.token } });
    const valid = Boolean(invite && !invite.usedAt && invite.expiresAt > new Date());
    return ok({ valid, email: valid ? invite?.email : null });
  });
}

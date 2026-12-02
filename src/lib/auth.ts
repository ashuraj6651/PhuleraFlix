import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare, hash } from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { LOGIN_RATE_LIMIT, clientIpFrom, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";

/**
 * next-auth passes authorize() a request whose `headers` may be a Headers
 * instance (pages router) or a plain record (app router) — handle both.
 */
function ipFromRequest(request: unknown): string {
  const headers = (request as { headers?: unknown } | undefined)?.headers;
  if (!headers) return "unknown";
  if (typeof (headers as Headers).get === "function") {
    return clientIpFrom(headers as Headers);
  }
  const h = headers as Record<string, string | undefined>;
  const fwd = h["x-forwarded-for"];
  if (fwd) return fwd.split(",")[0].trim();
  return h["x-real-ip"] ?? "unknown";
}

function matchesSecret(received: string, expected: string): boolean {
  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes);
}

/**
 * Auth.js (NextAuth v4) configuration — email/password credentials with a
 * JWT session. There is no public signup: accounts only exist through
 * admin-generated invitations (see /api/auth/register) or the server-side
 * bootstrap script. Roles are never taken from client input.
 */
export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Rate limit by client IP before touching the database.
        const ip = ipFromRequest(request);
        if (!rateLimit(`login:${ip}`, LOGIN_RATE_LIMIT).allowed) return null;

        const { email, password } = parsed.data;
        let user = await db.user.findUnique({ where: { email } });

        // The production database starts empty. Allow the configured owner to
        // create the first account by signing in once with the server-side
        // bootstrap credentials. This never opens public registration and
        // never promotes an existing account.
        const bootstrapEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const bootstrapPassword = process.env.ADMIN_PASSWORD;
        if (
          !user &&
          bootstrapEmail === email &&
          bootstrapPassword &&
          matchesSecret(password, bootstrapPassword)
        ) {
          try {
            user = await db.$transaction(
              async (tx) => {
                const current = await tx.user.findUnique({ where: { email } });
                if (current) return current;
                if ((await tx.user.count()) !== 0) return null;

                return tx.user.create({
                  data: {
                    email,
                    name: process.env.ADMIN_NAME?.trim() || "Owner",
                    passwordHash: await hash(password, 12),
                    role: "ADMIN",
                    status: "ACTIVE",
                    emailVerified: new Date(),
                  },
                });
              },
              { isolationLevel: "Serializable" },
            );
          } catch {
            // Another first-login request may have won the unique-email race.
            user = await db.user.findUnique({ where: { email } });
          }
        }

        if (!user?.passwordHash) return null;

        const valid = await compare(password, user.passwordHash);
        if (!valid) return null;

        // Disabled users cannot access the platform at all.
        if (user.status !== "ACTIVE") return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role === "ADMIN" ? "ADMIN" : "USER",
          status: "ACTIVE",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.status = user.status;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role ?? "USER";
        session.user.status = token.status ?? "ACTIVE";
      }
      return session;
    },
  },
};

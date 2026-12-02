import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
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
        const user = await db.user.findUnique({ where: { email } });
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

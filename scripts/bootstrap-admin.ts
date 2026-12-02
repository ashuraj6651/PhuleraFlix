/**
 * Server-side bootstrap: creates or resets the initial ADMIN account.
 *
 * Run:  bun scripts/bootstrap-admin.ts   (or: bun run bootstrap)
 *
 * Credentials come ONLY from environment variables (see .env.example):
 *   ADMIN_EMAIL, ADMIN_PASSWORD (min 8 chars, letter + number), ADMIN_NAME?
 *
 * The password is never printed. If an account with that email already
 * exists it is promoted to ADMIN and its password is reset — every other
 * account stays untouched. Clients can never reach this script or set roles.
 */
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const envSchema = z.object({
  ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters")
    .regex(/[A-Za-z]/, "ADMIN_PASSWORD must contain a letter")
    .regex(/[0-9]/, "ADMIN_PASSWORD must contain a number"),
  ADMIN_NAME: z.string().trim().min(1).optional(),
});

const db = new PrismaClient();

async function main() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Bootstrap aborted — invalid environment:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    console.error("\nSet ADMIN_EMAIL and ADMIN_PASSWORD in .env, then re-run: bun run bootstrap");
    process.exit(1);
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = parsed.data;
  const passwordHash = await hash(ADMIN_PASSWORD, 12);

  const existing = await db.user.findUnique({ where: { email: ADMIN_EMAIL } });
  const admin = existing
    ? await db.user.update({
        where: { email: ADMIN_EMAIL },
        data: { passwordHash, role: "ADMIN", status: "ACTIVE", name: ADMIN_NAME ?? existing.name },
      })
    : await db.user.create({
        data: {
          email: ADMIN_EMAIL,
          name: ADMIN_NAME ?? "Owner",
          passwordHash,
          role: "ADMIN",
          status: "ACTIVE",
          emailVerified: new Date(),
        },
      });

  console.log(
    `${existing ? "Reset existing" : "Created"} admin account:\n  id:     ${admin.id}\n  email:  ${admin.email}\n  role:   ${admin.role}\n  status: ${admin.status}`
  );
  console.log("Password was taken from ADMIN_PASSWORD (not printed).");
  console.log("For production, change ADMIN_PASSWORD to a strong value and keep it private.");
}

main()
  .catch((e) => {
    console.error("Bootstrap failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required for the first production deployment.");
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "ADMIN" || existing.status !== "ACTIVE") {
      throw new Error("The configured admin email already exists but is not an active admin. Resolve this in the protected admin database.");
    }
    console.log("Initial admin already exists; credentials were left unchanged.");
    return;
  }

  await db.user.create({
    data: {
      email,
      name: process.env.ADMIN_NAME?.trim() || "Owner",
      passwordHash: await hash(password, 12),
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: new Date(),
    },
  });
  console.log("Created the initial admin account from server environment variables.");
}

main()
  .catch((error) => {
    console.error("Initial admin setup failed:", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

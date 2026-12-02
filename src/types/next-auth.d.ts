import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "USER";
      status: "ACTIVE" | "DISABLED";
    } & DefaultSession["user"];
  }

  interface User {
    role?: "ADMIN" | "USER";
    status?: "ACTIVE" | "DISABLED";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "ADMIN" | "USER";
    status?: "ACTIVE" | "DISABLED";
  }
}

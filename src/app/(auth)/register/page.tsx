import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

type SearchParams = Promise<{ token?: string }>;

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return <RegisterForm token={token ?? ""} />;
}

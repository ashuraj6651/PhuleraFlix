import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address.")),
  password: z.string().min(1, "Password is required.").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Registration through an admin invitation. The invite token is validated
 * server-side; a new user can never choose a role.
 */
export const registerSchema = z.object({
  token: z.string().trim().min(16, "Invalid invitation token."),
  name: z.string().trim().min(1, "Name is required.").max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100, "Password is too long.")
    .regex(/[A-Za-z]/, "Password must contain a letter.")
    .regex(/[0-9]/, "Password must contain a number."),
});

export type RegisterInput = z.infer<typeof registerSchema>;

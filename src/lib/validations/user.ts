import { z } from "zod";

export const inviteCreateSchema = z.object({
  /** Optional: lock the invite to a specific email address. */
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address."))
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** 1–30 days until the invite expires. */
  expiresInDays: z.coerce.number().int().min(1).max(30).optional().default(7),
});

export type InviteCreateInput = z.infer<typeof inviteCreateSchema>;

/**
 * What an ADMIN may change about a user. Roles can only be changed here —
 * by an authenticated ADMIN — never through registration or profile APIs.
 */
export const userUpdateSchema = z
  .object({
    status: z.enum(["ACTIVE", "DISABLED"]).optional(),
    role: z.enum(["ADMIN", "USER"]).optional(),
    name: z.string().trim().min(1).max(80).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update." });

export type UserUpdateInput = z.infer<typeof userUpdateSchema>;

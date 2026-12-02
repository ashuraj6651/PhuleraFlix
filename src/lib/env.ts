import { z } from "zod";

/**
 * Server-side environment validation (Zod).
 * Never import this file from client components — it reads process.env.
 *
 * Mux credentials stay optional at build time: the app degrades gracefully
 * (playback tokens / asset verification report "not configured") so the
 * dashboard can still be used before the owner adds their Mux keys.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  PLAYBACK_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .min(60, "Playback tokens must live at least 60s")
    .max(86400, "Playback tokens must not live more than 24h")
    .default(900),
  // Mux Video API (management) credentials
  MUX_TOKEN_ID: z.string().optional(),
  MUX_TOKEN_SECRET: z.string().optional(),
  // Mux signing key for signed playback JWTs (Base64-encoded PKCS1 or PKCS8 RSA key)
  MUX_SIGNING_KEY_ID: z.string().optional(),
  MUX_SIGNING_PRIVATE_KEY_BASE64: z.string().optional(),
  // Only used by scripts/bootstrap-admin.ts
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  ADMIN_NAME: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function loadEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `- ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (!cached) cached = loadEnv();
  return cached;
}

export const isMuxApiConfigured = () =>
  Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET);

export const isMuxSigningConfigured = () =>
  Boolean(process.env.MUX_SIGNING_KEY_ID && process.env.MUX_SIGNING_PRIVATE_KEY_BASE64);

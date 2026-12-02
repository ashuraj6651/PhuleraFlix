import { z } from "zod";

/** Optional URL field: empty string or null becomes null. */
export const optionalUrl = z
  .union([z.url(), z.literal(""), z.null()])
  .optional()
  .nullable()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const optionalInt = z
  .union([z.coerce.number().int(), z.literal(""), z.null()])
  .optional()
  .nullable()
  .transform((v) => (v === "" || v === undefined || v === null ? null : (v as number)))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Must be a non-negative integer.");

export const contentStatusSchema = z.enum(["DRAFT", "PUBLISHED"]);
export const contentTypeSchema = z.enum(["MOVIE", "SERIES"]);
export const videoAssetStatusSchema = z.enum(["UNVERIFIED", "READY", "ERRORED"]);

export const genreNamesSchema = z
  .array(z.string().trim().min(1).max(60))
  .max(12, "Up to 12 genres.")
  .optional()
  .default([]);

export const videoAssetCreateSchema = z
  .object({
    label: z.string().trim().max(120).optional().nullable(),
    muxPlaybackId: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{4,64}$/, "Playback IDs look like 'AbCdEf123456' (URL-safe, no spaces)."),
    muxAssetId: z
      .string()
      .trim()
      .max(64)
      .regex(/^[A-Za-z0-9]*$/, "Mux asset IDs are alphanumeric.")
      .optional()
      .transform((v) => (v === "" ? null : v || null)),
    status: videoAssetStatusSchema.optional().default("UNVERIFIED"),
    isPrimary: z.boolean().optional().default(false),
    playbackPolicy: z.enum(["SIGNED", "PUBLIC"]).optional().default("SIGNED"),
    durationSec: optionalInt,
    contentId: z.string().cuid().optional(),
    episodeId: z.string().cuid().optional(),
  })
  .refine((v) => Boolean(v.contentId) !== Boolean(v.episodeId), {
    message: "A video asset must belong to exactly one movie or one episode.",
    path: ["contentId"],
  });

// Defined independently of the create schema — zod v4 forbids .omit() on
// object schemas that carry .refine().
export const videoAssetUpdateSchema = z.object({
  label: z.string().trim().max(120).optional().nullable(),
  muxPlaybackId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{4,64}$/, "Playback IDs look like 'AbCdEf123456' (URL-safe, no spaces).")
    .optional(),
  muxAssetId: z
    .string()
    .trim()
    .max(64)
    .regex(/^[A-Za-z0-9]*$/, "Mux asset IDs are alphanumeric.")
    .optional()
    .transform((v) => (v === "" ? null : v || null)),
  status: videoAssetStatusSchema.optional(),
  isPrimary: z.boolean().optional(),
  playbackPolicy: z.enum(["SIGNED", "PUBLIC"]).optional(),
  durationSec: optionalInt,
});

export const contentCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  description: z.string().trim().min(1, "Description is required.").max(5000),
  type: contentTypeSchema.default("MOVIE"),
  posterUrl: optionalUrl,
  backdropUrl: optionalUrl,
  releaseYear: optionalInt,
  language: z.string().trim().max(80).optional().nullable(),
  durationSec: optionalInt,
  status: contentStatusSchema.optional().default("DRAFT"),
  featured: z.boolean().optional().default(false),
  genres: genreNamesSchema,
});

export const contentUpdateSchema = contentCreateSchema.partial();

export const seasonCreateSchema = z.object({
  seasonNumber: z.coerce.number().int().min(1, "Season number must be 1 or higher.").max(100),
  title: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
});

export const seasonUpdateSchema = seasonCreateSchema.partial();

export const episodeCreateSchema = z.object({
  episodeNumber: z.coerce.number().int().min(1, "Episode number must be 1 or higher.").max(1000),
  title: z.string().trim().min(1, "Episode title is required.").max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  durationSec: optionalInt,
  posterUrl: optionalUrl,
  published: z.boolean().optional().default(true),
});

export const episodeUpdateSchema = episodeCreateSchema.partial();

export const genreCreateSchema = z.object({
  name: z.string().trim().min(1, "Genre name is required.").max(60),
});

export type ContentCreateInput = z.infer<typeof contentCreateSchema>;
export type ContentUpdateInput = z.infer<typeof contentUpdateSchema>;
export type VideoAssetCreateInput = z.infer<typeof videoAssetCreateSchema>;
export type VideoAssetUpdateInput = z.infer<typeof videoAssetUpdateSchema>;

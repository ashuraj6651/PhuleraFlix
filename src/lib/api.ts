import type { ApiResponse } from "@/types";

export function ok<T>(data: T, init?: ResponseInit): NextResponseJson<ApiResponse<T>> {
  return Response.json({ ok: true, data }, init) as NextResponseJson<ApiResponse<T>>;
}

export function fail(error: string, status = 400, code?: string): NextResponseJson<ApiResponse<never>> {
  return Response.json({ ok: false, error, ...(code ? { code } : {}) }, { status }) as NextResponseJson<ApiResponse<never>>;
}

export type NextResponseJson<T> = Response;

/** 401 — not signed in / session invalid */
export const unauthorized = () => fail("You must be signed in to do that.", 401);

/** 403 — signed in but not allowed (role or account state) */
export const forbidden = (msg = "You do not have permission to do that.") => fail(msg, 403);

export const notFound = (msg = "Not found.") => fail(msg, 404);

/**
 * Wraps a route handler: unexpected errors are logged server-side and
 * reduced to a safe, generic client message (no internals leak).
 */
export async function handleRoute<T>(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    console.error("[api] unhandled route error:", e);
    return fail("Something went wrong. Please try again later.", 500);
  }
}

import { ValidationError, NotFoundError } from "@/services/movie.service";

/**
 * Runs a service call and returns its result, translating domain errors
 * into safe 400/404 responses. Unexpected errors propagate to handleRoute.
 */
export async function runService<T>(fn: () => Promise<T>): Promise<Response> {
  try {
    return ok(await fn());
  } catch (e) {
    if (e instanceof ValidationError) return fail(e.message, 400);
    if (e instanceof NotFoundError) return fail(e.message, 404);
    throw e;
  }
}

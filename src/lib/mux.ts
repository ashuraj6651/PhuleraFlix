import { Mux } from "@mux/mux-node";
import { createPrivateKey } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { getEnv, isMuxApiConfigured, isMuxSigningConfigured } from "@/lib/env";

/**
 * Mux Video integration.
 *
 * - Management API client (asset lookup / verification) when
 *   MUX_TOKEN_ID + MUX_TOKEN_SECRET are configured.
 * - Signed playback JWTs minted server-side with jose (RS256) from the
 *   Base64-encoded signing key — secrets never reach the browser.
 */

let cachedClient: Mux | null = null;

export function getMuxClient(): Mux | null {
  if (!isMuxApiConfigured()) return null;
  if (!cachedClient) {
    const env = getEnv();
    cachedClient = new Mux({
      tokenId: env.MUX_TOKEN_ID!,
      tokenSecret: env.MUX_TOKEN_SECRET!,
    });
  }
  return cachedClient;
}

function loadSigningKey(): Promise<CryptoKey> | null {
  if (!isMuxSigningConfigured()) return null;
  const env = getEnv();
  // The key is stored Base64-encoded; decode it server-side before signing.
  // Normalize escaped newlines so the value can live in a single-line env var.
  const b64 = env.MUX_SIGNING_PRIVATE_KEY_BASE64!.replace(/\s+/g, "");
  const pem = Buffer.from(b64, "base64")
    .toString("utf8")
    .replace(/\\n/g, "\n")
    .trim();
  if (!pem.includes("PRIVATE KEY")) {
    throw new Error(
      "MUX_SIGNING_PRIVATE_KEY_BASE64 does not decode to a PEM private key"
    );
  }
  // Mux keys are commonly downloaded as PKCS#1 (BEGIN RSA PRIVATE KEY),
  // while jose's importPKCS8 requires PKCS#8 (BEGIN PRIVATE KEY). Normalize
  // PKCS#1 in memory; the private key remains server-only.
  const pkcs8Pem = pem.includes("BEGIN RSA PRIVATE KEY")
    ? createPrivateKey(pem).export({ type: "pkcs8", format: "pem" }).toString()
    : pem;
  return importPKCS8(pkcs8Pem, "RS256", { extractable: false });
}

export type MuxAudience = "v" | "t" | "s";

/**
 * Mint a short-lived signed playback JWT for a Mux playback ID.
 * Claims: sub = playback id, aud = resource type, exp = now + ttl,
 * header kid = MUX_SIGNING_KEY_ID. Algorithm: RS256 (per Mux docs).
 */
export async function signPlaybackToken(
  playbackId: string,
  ttlSeconds: number,
  audience: MuxAudience = "v"
): Promise<{ token: string; expiresAt: Date }> {
  if (!isMuxSigningConfigured()) {
    throw new Error("SIGNING_NOT_CONFIGURED");
  }
  const env = getEnv();
  const key = await loadSigningKey();
  if (!key) throw new Error("SIGNING_NOT_CONFIGURED");

  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "RS256", typ: "JWT", kid: env.MUX_SIGNING_KEY_ID! })
    .setSubject(playbackId)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(key);

  return { token, expiresAt: new Date(exp * 1000) };
}

export type MuxAssetCheck = {
  verified: boolean;
  status: "READY" | "ERRORED" | "UNVERIFIED";
  message: string;
  muxAssetId?: string | null;
  assetStatus?: string | null;
  durationSec?: number | null;
};

/**
 * Validate a playback ID against the Mux API (requires MUX_TOKEN_ID/SECRET).
 * Looks up the playback ID, then the owning asset to read its status.
 */
export async function checkPlaybackIdWithMux(
  playbackId: string,
  muxAssetId?: string | null
): Promise<MuxAssetCheck> {
  const client = getMuxClient();
  if (!client) {
    return {
      verified: false,
      status: "UNVERIFIED",
      message: "Mux API credentials (MUX_TOKEN_ID / MUX_TOKEN_SECRET) are not configured.",
    };
  }

  try {
    let assetId = muxAssetId ?? null;
    let asset: { status?: string; duration?: number | null } | null = null;

    try {
      // Resolve playback ID -> asset via the playback-ids endpoint.
      const playback = await client.video.playbackIds.retrieve(playbackId);
      assetId = (playback as unknown as { data?: { asset_id?: string } }).data?.asset_id ?? assetId;
    } catch {
      // The playback-ids lookup may be unavailable; fall through to asset ID.
    }

    if (assetId) {
      const assetRes = await client.video.assets.retrieve(assetId);
      const raw = assetRes as unknown as { data?: { status?: string; duration?: number | null } };
      asset = raw.data ?? (assetRes as unknown as { status?: string; duration?: number | null });
    }

    if (!asset && !assetId) {
      return {
        verified: false,
        status: "UNVERIFIED",
        message: "Could not resolve this playback ID against Mux. Double-check the ID.",
      };
    }

    if (asset?.status === "ready") {
      return {
        verified: true,
        status: "READY",
        message: "Asset is READY on Mux.",
        muxAssetId: assetId,
        assetStatus: asset.status,
        durationSec: asset.duration ? Math.round(asset.duration) : null,
      };
    }

    if (asset?.status === "errored") {
      return {
        verified: true,
        status: "ERRORED",
        message: "The Mux asset is in ERRORED state.",
        muxAssetId: assetId,
        assetStatus: asset.status,
      };
    }

    return {
      verified: true,
      status: "UNVERIFIED",
      message: `Mux asset status: ${asset?.status ?? "unknown"}.`,
      muxAssetId: assetId,
      assetStatus: asset?.status ?? null,
    };
  } catch (e) {
    const status =
      typeof e === "object" && e !== null && "status" in e
        ? String((e as { status?: number }).status)
        : undefined;
    return {
      verified: false,
      status: status === "404" ? "ERRORED" : "UNVERIFIED",
      message:
        status === "404"
          ? "Mux returned 404 — this playback ID or asset ID does not exist on your account."
          : "Mux API lookup failed. Check your MUX_TOKEN_ID / MUX_TOKEN_SECRET.",
    };
  }
}

export type MuxConfigReport = {
  apiConfigured: boolean;
  signingConfigured: boolean;
  signingKeyId: string | null;
  apiPingOk: boolean;
  apiPingMessage: string;
  tokenTtlSeconds: number;
};

/** Dashboard "validate playback configuration" report. */
export async function getMuxConfigReport(): Promise<MuxConfigReport> {
  const env = getEnv();
  const report: MuxConfigReport = {
    apiConfigured: isMuxApiConfigured(),
    signingConfigured: isMuxSigningConfigured(),
    signingKeyId: env.MUX_SIGNING_KEY_ID ?? null,
    apiPingOk: false,
    apiPingMessage: "",
    tokenTtlSeconds: env.PLAYBACK_TOKEN_TTL_SECONDS,
  };

  if (!report.apiConfigured) {
    report.apiPingMessage = "MUX_TOKEN_ID / MUX_TOKEN_SECRET not set — asset verification disabled.";
    return report;
  }

  try {
    const client = getMuxClient()!;
    await client.video.assets.list({ limit: 1 });
    report.apiPingOk = true;
    report.apiPingMessage = "Mux API credentials are valid.";
  } catch {
    report.apiPingMessage = "Mux API credentials rejected — check MUX_TOKEN_ID / MUX_TOKEN_SECRET.";
  }
  return report;
}

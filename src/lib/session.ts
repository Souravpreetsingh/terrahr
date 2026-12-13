/**
 * Stateless signed session tokens. Web Crypto only, so this module is safe to
 * import from the proxy (edge/runtime-agnostic).
 */
export const SESSION_COOKIE = "freelancersbix_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionRole = "hr_admin" | "employee";

export type SessionPayload = {
  uid: number;
  role: SessionRole;
  ver: number;
  exp: number;
};

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set");
  return value;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function key() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(
  payload: Omit<SessionPayload, "exp"> & { exp?: number },
) {
  const body: SessionPayload = {
    uid: payload.uid,
    role: payload.role,
    // Sessions issued before token versioning are treated as version 0.
    ver: payload.ver ?? 0,
    exp: payload.exp ?? Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(body)));
  const signature = await crypto.subtle.sign(
    "HMAC",
    await key(),
    encoder.encode(encoded),
  );
  return `${encoded}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(
  token: string | undefined | null,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await key(),
      fromBase64Url(signature),
      encoder.encode(encoded),
    );
    if (!valid) return null;
    const payload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encoded)),
    ) as SessionPayload;
    if (
      typeof payload.uid !== "number" ||
      (payload.role !== "hr_admin" && payload.role !== "employee") ||
      typeof payload.exp !== "number" ||
      payload.exp * 1000 < Date.now()
    ) {
      return null;
    }
    if (typeof payload.ver !== "number") payload.ver = 0;
    return payload;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_SECONDS,
};

export function homeForRole(role: SessionRole) {
  return role === "hr_admin" ? "/dashboard" : "/me/dashboard";
}

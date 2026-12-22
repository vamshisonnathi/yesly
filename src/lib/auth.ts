import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "yesly_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

/**
 * Signing key, in order of preference:
 *  1. AUTH_SECRET, if the deployer set one (their own secret, kept outside the database).
 *  2. A random secret the app generated on first start and stored in the
 *     `app_settings` table, mixed with ADMIN_PASSWORD. Nothing to configure, and
 *     nothing guessable from a session cookie. Changing the password signs
 *     everyone out.
 * Setting or changing AUTH_SECRET signs everyone out (that is how you revoke sessions).
 */
const STORED_SECRET_NAME = "auth_secret";
let cachedKey: { id: string; key: Uint8Array } | undefined;
let storedSecret: Promise<string> | undefined;

/** Read the generated secret, creating it once. Safe when several instances start together. */
function loadStoredSecret(): Promise<string> {
  storedSecret ??= (async () => {
    const prisma = db();
    await prisma.$executeRaw`
      INSERT INTO app_settings (name, value) VALUES (${STORED_SECRET_NAME}, ${randomBytes(48).toString("base64url")})
      ON CONFLICT (name) DO NOTHING`;
    const rows = await prisma.$queryRaw<{ value: string }[]>`
      SELECT value FROM app_settings WHERE name = ${STORED_SECRET_NAME}`;
    return rows[0]!.value;
  })().catch((err: unknown) => {
    storedSecret = undefined; // retry on the next request instead of caching a failure
    throw err;
  });
  return storedSecret;
}

async function key(): Promise<Uint8Array> {
  const e = env();
  if (e.AUTH_SECRET) {
    const id = `env:${e.AUTH_SECRET}`;
    if (cachedKey?.id === id) return cachedKey.key;
    const k = new Uint8Array(createHash("sha256").update(e.AUTH_SECRET).digest());
    cachedKey = { id, key: k };
    return k;
  }
  const stored = await loadStoredSecret();
  const id = `db:${stored}:${e.ADMIN_PASSWORD}`;
  if (cachedKey?.id === id) return cachedKey.key;
  const k = new Uint8Array(createHmac("sha256", stored).update(`yesly-session-v1:${e.ADMIN_PASSWORD}`).digest());
  cachedKey = { id, key: k };
  return k;
}

export function passwordMatches(candidate: string): boolean {
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(env().ADMIN_PASSWORD).digest();
  return timingSafeEqual(a, b);
}

export async function issueSession(): Promise<{ token: string; maxAge: number }> {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(await key());
  return { token, maxAge: SESSION_TTL_SECONDS };
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, await key(), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false; // expired / tampered: not an error, just not logged in
  }
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

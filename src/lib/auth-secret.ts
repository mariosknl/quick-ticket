export class MissingAuthSecretError extends Error {
  constructor() {
    super(
      "AUTH_SECRET is not set. Add a long random string to your environment before signing in."
    );
    this.name = "MissingAuthSecretError";
  }
}

/**
 * Returns the HMAC key for session JWTs.
 * Throws when AUTH_SECRET is missing so tokens are never signed with a known fallback.
 */
export function getAuthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new MissingAuthSecretError();
  }

  return new TextEncoder().encode(secret);
}

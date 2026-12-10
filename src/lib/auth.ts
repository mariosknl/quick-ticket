import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { logEvent } from "@/utils/sentry";
import {
  getAuthSecretKey,
  MissingAuthSecretError,
} from "@/lib/auth-secret";

const cookieName = "auth-token";

type AuthTokenPayload = JWTPayload & {
  userId: string;
};

// Encrypt and sign token
export async function signAuthToken(payload: AuthTokenPayload) {
  try {
    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(getAuthSecretKey());

    return token;
  } catch (error) {
    if (error instanceof MissingAuthSecretError) {
      throw error;
    }

    logEvent("Token signing failed", "auth", { payload }, "error", error);
    throw new Error("Token signing failed");
  }
}

// Decrypt and verify token
export async function verifyAuthToken<T>(token: string): Promise<T> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey());

    return payload as T;
  } catch (error) {
    if (error instanceof MissingAuthSecretError) {
      throw error;
    }

    logEvent(
      "Token decryption failed",
      "auth",
      { tokenSnippet: token.slice(0, 10) },
      "error",
      error
    );
    throw new Error("Token decryption failed");
  }
}

// Set the auth cookie
export async function setAuthCookie(token: string) {
  try {
    const cookieStore = await cookies();
    cookieStore.set(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
  } catch (error) {
    logEvent("Failed to set cookie", "auth", { token }, "error", error);
  }
}

// Get the auth cookie
export async function getAuthCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName);
  return token?.value;
}

// Remove auth token cookie
export async function removeAuthCookie() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(cookieName);
  } catch (error) {
    logEvent("Failed to remove cookie", "auth", {}, "error", error);
  }
}

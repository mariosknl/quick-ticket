import { verifyAuthToken, getAuthCookie } from "@/lib/auth";
import { prisma } from "@/db/prisma";

type AuthPayload = {
  userId: string;
};

function isDynamicServerError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    error.digest === "DYNAMIC_SERVER_USAGE"
  );
}

export async function getCurrentUser() {
  try {
    // Read the cookie before any env check so Next.js treats auth pages as dynamic.
    const token = await getAuthCookie();
    if (!token) return null;

    if (!process.env.DATABASE_URL || !process.env.AUTH_SECRET) {
      return null;
    }

    const payload = (await verifyAuthToken(token)) as AuthPayload;

    if (!payload?.userId) return null;

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    return user;
  } catch (error) {
    if (isDynamicServerError(error)) {
      throw error;
    }

    console.log("Error getting the current user", error);
    return null;
  }
}

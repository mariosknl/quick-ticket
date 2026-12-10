"use server";

import {
  DATABASE_NOT_CONFIGURED_MESSAGE,
  isDatabaseConfigured,
  prisma,
} from "@/db/prisma";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { logEvent } from "@/utils/sentry";
import { signAuthToken, setAuthCookie, removeAuthCookie } from "@/lib/auth";
import { MissingAuthSecretError } from "@/lib/auth-secret";

type ResponseResult = {
  success: boolean;
  message: string;
};

function actionError(error: unknown, fallback: string): ResponseResult {
  if (error instanceof MissingAuthSecretError) {
    return { success: false, message: error.message };
  }

  return { success: false, message: fallback };
}

// register a new user
export async function registerUser(
  prevState: ResponseResult,
  formData: FormData
): Promise<ResponseResult> {
  try {
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!name || !email || !password) {
      logEvent(
        "Validation error: Missing registered fields",
        "auth",
        { name, email },
        "warning"
      );
      return { success: false, message: "Missing required fields" };
    }

    if (!isDatabaseConfigured()) {
      return { success: false, message: DATABASE_NOT_CONFIGURED_MESSAGE };
    }

    // check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      logEvent(
        `Validation error: User already exists - ${email}`,
        "auth",
        { email },
        "warning"
      );
      return { success: false, message: "User already exists" };
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    // sign and set auth token
    const token = await signAuthToken({ userId: user.id });
    await setAuthCookie(token);

    logEvent(
      `User registered successfully: ${email}`,
      "auth",
      { userId: user.id, email },
      "info"
    );

    return { success: true, message: "Registration successful" };
  } catch (error) {
    logEvent(
      "Unexpected error during registration",
      "auth",
      {},
      "error",
      error
    );
    return actionError(error, "Something went wrong, please try again");
  }
}

// Log user out and remove auth cookie
export async function logoutUser(): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    await removeAuthCookie();

    logEvent("User logged out successfully", "auth", {}, "info");
  } catch (error) {
    logEvent("Unexpected error during logout", "auth", {}, "error", error);

    return { success: false, message: "Logout failed. Please try again" };
  }

  // redirect() throws, so it must stay outside the try/catch above.
  redirect("/");
}

// Log user in
export async function loginUser(
  prevState: ResponseResult,
  formData: FormData
): Promise<ResponseResult> {
  try {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email || !password) {
      logEvent(
        "Validation error: Missing login fields",
        "auth",
        { email },
        "warning"
      );
      return { success: false, message: "Email and password are required" };
    }

    if (!isDatabaseConfigured()) {
      return { success: false, message: DATABASE_NOT_CONFIGURED_MESSAGE };
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.password) {
      logEvent(
        `Login failed: User not found - ${email}`,
        "auth",
        { email },
        "warning"
      );

      return { success: false, message: "Invalid email or password" };
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      logEvent(
        "Login failed: Incorrect password",
        "auth",
        { email },
        "warning"
      );

      return { success: false, message: "Invalid email or password" };
    }

    const token = await signAuthToken({ userId: user.id });
    await setAuthCookie(token);

    return { success: true, message: "Login successful" };
  } catch (error) {
    logEvent("Unexpected error during login", "auth", {}, "error", error);

    return actionError(error, "Error during log in");
  }
}

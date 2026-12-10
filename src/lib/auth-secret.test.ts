import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getAuthSecretKey, MissingAuthSecretError } from "./auth-secret.ts";

const originalSecret = process.env.AUTH_SECRET;

afterEach(() => {
  if (originalSecret === undefined) {
    delete process.env.AUTH_SECRET;
  } else {
    process.env.AUTH_SECRET = originalSecret;
  }
});

describe("getAuthSecretKey", () => {
  it("refuses to sign sessions when AUTH_SECRET is missing", () => {
    delete process.env.AUTH_SECRET;

    assert.throws(() => getAuthSecretKey(), MissingAuthSecretError);
  });

  it("encodes the configured secret", () => {
    process.env.AUTH_SECRET = "test-secret";

    assert.deepEqual(
      getAuthSecretKey(),
      new TextEncoder().encode("test-secret")
    );
  });
});

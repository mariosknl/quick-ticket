import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isTicketOwner } from "./ticket-access.ts";

describe("isTicketOwner", () => {
  const ticket = { userId: "user-1" };

  it("allows the owner", () => {
    assert.equal(isTicketOwner(ticket, "user-1"), true);
  });

  it("rejects a different user", () => {
    assert.equal(isTicketOwner(ticket, "user-2"), false);
  });

  it("rejects a missing ticket or user", () => {
    assert.equal(isTicketOwner(null, "user-1"), false);
    assert.equal(isTicketOwner(ticket, null), false);
    assert.equal(isTicketOwner(undefined, undefined), false);
  });
});

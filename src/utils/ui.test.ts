import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPriorityClass } from "./ui.ts";

describe("getPriorityClass", () => {
  it("styles the three priorities differently", () => {
    assert.equal(getPriorityClass("High"), "text-red-600 font-bold");
    assert.equal(getPriorityClass("Medium"), "text-yellow-600 font-bold");
    assert.equal(getPriorityClass("Low"), "text-green-600 font-bold");
  });

  it("falls back for an unknown priority", () => {
    assert.equal(getPriorityClass("Urgent"), "text-gray-600 font-bold");
  });
});

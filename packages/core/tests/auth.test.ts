import { describe, expect, it } from "vitest";
import { indianMobile } from "../src/auth";

describe("indianMobile", () => {
  it("accepts common ways of writing a number", () => {
    for (const input of ["9876543210", "98765 43210", "+91 98765-43210", "919876543210", "09876543210"])
      expect(indianMobile(input)).toBe("+919876543210");
  });
  it("keeps numbers that start with 91", () => expect(indianMobile("9123456780")).toBe("+919123456780"));
  it("rejects other input", () => {
    for (const input of ["", "12345", "1234567890", "98765abcde"]) expect(indianMobile(input)).toBeNull();
  });
});

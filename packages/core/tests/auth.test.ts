import { describe, expect, it } from "vitest";
import { indianMobile, nextPage, personName } from "../src/auth";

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

it("accepts names in any Indian script and refuses other text", () => {
  expect(personName("  Ravi   Kumar ")).toBe("Ravi Kumar");
  for (const ok of ["Asha D'Souza", "K. Meena", "रवि कुमार", "கவிதா"]) expect(personName(ok)).toBe(ok);
  for (const bad of ["", "R", "12345", "<b>x</b>", "a".repeat(61)]) expect(personName(bad)).toBeNull();
});
it("goes only to pages of this website after the login", () => {
  expect(nextPage("/trip?from=Delhi&to=Agra%20Fort")).toBe("/trip?from=Delhi&to=Agra%20Fort");
  for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/a b"]) expect(nextPage(bad)).toBe("/");
});

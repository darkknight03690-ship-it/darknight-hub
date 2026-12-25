import test from "node:test";
import assert from "node:assert/strict";
import { honeypotFilled, normaliseEmail, validateEmail } from "../lib/join/validate.js";
import { hashToken, newToken, safeEqual } from "../lib/join/tokens.js";

test("normalises email to lower-case trim", function () {
  assert.equal(normaliseEmail("  Alex@Example.COM "), "alex@example.com");
});

test("rejects missing and malformed emails", function () {
  assert.equal(validateEmail("").ok, false);
  assert.equal(validateEmail("not-an-email").ok, false);
  assert.equal(validateEmail("a@b").ok, false);
  assert.equal(validateEmail("ok@example.com").ok, true);
  assert.equal(validateEmail("o'brien@example.com").ok, true);
});

test("honeypot is filled only when non-empty", function () {
  assert.equal(honeypotFilled(""), false);
  assert.equal(honeypotFilled(" http://spam "), true);
});

test("token hashes differ by secret and compare safely", function () {
  const token = newToken();
  const a = hashToken(token, "secret-a");
  const b = hashToken(token, "secret-b");
  assert.notEqual(a, b);
  assert.equal(safeEqual("token-value", "token-value"), true);
  assert.equal(safeEqual("token-value", "token-other"), false);
});

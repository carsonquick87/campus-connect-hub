import assert from "node:assert/strict";
import test from "node:test";

import { requireEmail, ValidationError } from "../src/utils/validation.js";

test("accepts iu email addresses", () => {
  assert.equal(requireEmail("student@iu.edu"), "student@iu.edu");
});

test("rejects non-iu email addresses", () => {
  assert.throws(() => requireEmail("student@gmail.com"), {
    name: ValidationError.name,
    message: "email must be an IU email address.",
  });
});

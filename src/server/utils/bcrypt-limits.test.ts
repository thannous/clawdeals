import { expect, it } from "vitest";
import { hashApiKeySecret, verifyApiKeySecret } from "./api-keys";
import { hashToken, verifyTokenHash } from "./owner-verification";

// Generated credentials are shorter than the bcrypt boundary, so browser
// journeys cannot detect two inputs that collide after UTF-8 truncation.
it.each([
  { kind: "API key", hash: hashApiKeySecret, verify: verifyApiKeySecret },
  { kind: "owner token", hash: hashToken, verify: verifyTokenHash }
])("rejects a $kind with extra bytes beyond the bcrypt limit", async ({ hash, verify }) => {
  const limit = "é".repeat(36);
  const digest = await hash(limit);
  await expect(verify(limit, digest)).resolves.toBe(true);
  await expect(verify(limit + "x", digest)).resolves.toBe(false);
  await expect(hash(limit + "x")).rejects.toThrow(RangeError);
});

import { createHash } from "node:crypto";

const UUID_NAMESPACE = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");
const FIXTURE_KEY = "credi-staging-e2e-v1";

/**
 * Creates a stable, domain-separated UUIDv8 identifier for synthetic Staging fixtures.
 * SHA-256 is truncated to 128 bits; UUID version and variant bits are then applied.
 */
export function deterministicUuid(name) {
  if (typeof name !== "string" || name.length === 0) {
    throw new TypeError("A non-empty fixture name is required.");
  }

  const digest = createHash("sha256")
    .update(UUID_NAMESPACE)
    .update(FIXTURE_KEY + ":" + name)
    .digest();
  const bytes = Buffer.from(digest.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

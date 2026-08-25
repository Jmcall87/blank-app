import { describe, expect, it } from "vitest";
import { jitterCoords, precisionRadius, inZone } from "../server/jitter";
import { encryptSecret, decryptSecret, maskSecret } from "../server/crypto";
import { hashPassword, verifyPassword } from "../server/auth";

describe("coordinate privacy", () => {
  it("jitters deterministically for the same seed", () => {
    const a = jitterCoords(37.7749, -122.4194, "seed-1", 9);
    const b = jitterCoords(37.7749, -122.4194, "seed-1", 9);
    expect(a).toEqual(b);
  });

  it("never returns the raw coordinate", () => {
    for (let i = 0; i < 50; i++) {
      const j = jitterCoords(51.5, -0.12, `s${i}`, 9);
      expect(j.lat).not.toBe(51.5);
      expect(j.lng).not.toBe(-0.12);
      expect(Math.abs(j.lat)).toBeLessThanOrEqual(85);
    }
  });

  it("keeps offsets within roughly twice the requested radius", () => {
    for (let i = 0; i < 200; i++) {
      const j = jitterCoords(48.85, 2.35, `d${i}`, 10);
      const dLat = Math.abs(j.lat - 48.85) * 110.574;
      expect(dLat).toBeLessThan(11);
    }
  });

  it("precision levels map to sane radii", () => {
    expect(precisionRadius("exact")).toBeLessThan(precisionRadius("neighborhood"));
    expect(precisionRadius("neighborhood")).toBeLessThan(precisionRadius("city"));
  });

  it("privacy zone containment works", () => {
    const zone = { center_lat: 40.0, center_lng: -74.0, radius_m: 1000 };
    expect(inZone(40.001, -74.001, zone)).toBe(true);
    expect(inZone(41.5, -74.0, zone)).toBe(false);
  });
});

describe("secret storage", () => {
  it("round-trips AES-256-GCM", () => {
    const secret = "sk-test-key-1234567890";
    const enc = encryptSecret(secret);
    expect(enc).not.toContain(secret);
    expect(decryptSecret(enc)).toBe(secret);
  });

  it("masks without revealing", () => {
    const enc = encryptSecret("super-secret-api-key-value");
    const masked = maskSecret(enc);
    expect(masked.length).toBeLessThanOrEqual(9);
    expect(masked).not.toContain("api-key-value");
  });
});

describe("password hashing", () => {
  it("verifies correct password, rejects wrong", () => {
    const stored = hashPassword("stillness123");
    expect(stored).not.toContain("stillness123");
    expect(verifyPassword("stillness123", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
    expect(verifyPassword("x", null)).toBe(false);
  });
});

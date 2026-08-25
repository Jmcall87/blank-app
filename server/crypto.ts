import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data");

function masterKey(): Buffer {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, "master.key");
  let hex = process.env.MASTER_KEY;
  if (!hex && fs.existsSync(file)) hex = fs.readFileSync(file, "utf8").trim();
  if (!hex || hex.length !== 64) {
    hex = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(file, hex, { mode: 0o600 });
  }
  return Buffer.from(hex, "hex");
}

const KEY = masterKey();

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptSecret(payload: string): string {
  const [ivHex, tagHex, encHex] = payload.split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(encHex, "hex")), decipher.final()]).toString("utf8");
}

export function maskSecret(payload: string): string {
  try {
    const plain = decryptSecret(payload);
    return plain.slice(0, 3) + "…".repeat(Math.max(0, Math.min(6, plain.length - 3)));
  } catch {
    return "[unreadable]";
  }
}

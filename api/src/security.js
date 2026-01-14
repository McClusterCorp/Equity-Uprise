import crypto from "crypto";

const ITERATIONS = 120000;
const KEYLEN = 32;
const DIGEST = "sha256";

export const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEYLEN, DIGEST).toString("hex");
  return `pbkdf2$${ITERATIONS}$${salt}$${hash}`;
};

export const verifyPassword = (password, stored) => {
  if (!stored || !stored.startsWith("pbkdf2$")) {
    return false;
  }
  const [, iterStr, salt, hash] = stored.split("$");
  const iter = Number(iterStr);
  if (!iter || !salt || !hash) {
    return false;
  }
  const candidate = crypto.pbkdf2Sync(password, salt, iter, KEYLEN, DIGEST).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
};

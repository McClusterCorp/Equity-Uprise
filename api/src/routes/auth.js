import jwt from "jsonwebtoken";
import { query, withClient } from "../db.js";
import { hashPassword, verifyPassword } from "../security.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change";
const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 10);

const issueToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tier: user.tier
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );

const createOtp = async (phone) => {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  await query(
    "INSERT INTO otp_codes (phone, code, expires_at) VALUES ($1, $2, $3)",
    [phone, code, expiresAt]
  );
  console.log(`[OTP] ${phone} -> ${code}`);
  return code;
};

export const registerAuthRoutes = (app) => {
  app.post("/auth/register", async (request, reply) => {
    const { email, password, phone } = request.body || {};
    if (!email || !password || !phone) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }

    const passwordHash = hashPassword(password);
    try {
      const { rows } = await query(
        "INSERT INTO users (email, password_hash, phone, role, tier) VALUES ($1, $2, $3, 'member', 'free') RETURNING id, email, role, tier",
        [email.toLowerCase(), passwordHash, phone]
      );
      await createOtp(phone);
      reply.send({ user: rows[0], next: "verify_otp" });
    } catch (err) {
      if (String(err.message || "").includes("users_email_key")) {
        reply.code(409).send({ error: "email_in_use" });
        return;
      }
      reply.code(500).send({ error: "register_failed" });
    }
  });

  app.post("/auth/request-otp", async (request, reply) => {
    const { phone } = request.body || {};
    if (!phone) {
      reply.code(400).send({ error: "missing_phone" });
      return;
    }
    await createOtp(phone);
    reply.send({ sent: true });
  });

  app.post("/auth/verify-otp", async (request, reply) => {
    const { phone, code } = request.body || {};
    if (!phone || !code) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }

    const { rows } = await query(
      "SELECT id, phone, code, expires_at, consumed_at FROM otp_codes WHERE phone = $1 ORDER BY created_at DESC LIMIT 1",
      [phone]
    );
    const record = rows[0];
    if (!record || record.consumed_at) {
      reply.code(400).send({ error: "otp_invalid" });
      return;
    }
    if (record.code !== String(code)) {
      reply.code(400).send({ error: "otp_invalid" });
      return;
    }
    if (new Date(record.expires_at) < new Date()) {
      reply.code(400).send({ error: "otp_expired" });
      return;
    }

    await withClient(async (client) => {
      await client.query("UPDATE otp_codes SET consumed_at = NOW() WHERE id = $1", [record.id]);
      await client.query("UPDATE users SET phone_verified = true WHERE phone = $1", [phone]);
    });

    reply.send({ verified: true });
  });

  app.post("/auth/login", async (request, reply) => {
    const { email, password } = request.body || {};
    if (!email || !password) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }

    const { rows } = await query(
      "SELECT id, email, password_hash, role, tier, phone_verified FROM users WHERE email = $1",
      [email.toLowerCase()]
    );
    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      reply.code(401).send({ error: "invalid_credentials" });
      return;
    }
    if (!user.phone_verified) {
      reply.code(403).send({ error: "phone_unverified" });
      return;
    }

    const token = issueToken(user);
    reply.send({ token, user: { id: user.id, email: user.email, role: user.role, tier: user.tier } });
  });

  app.post("/members/upgrade", async (request, reply) => {
    const { userId, tier } = request.body || {};
    if (!userId || !tier) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }
    if (!['free', 'paid'].includes(tier)) {
      reply.code(400).send({ error: "invalid_tier" });
      return;
    }
    const auth = request.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) {
      reply.code(401).send({ error: "missing_token" });
      return;
    }
    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      reply.code(401).send({ error: "invalid_token" });
      return;
    }
    if (payload.sub !== userId && payload.role !== "super_admin") {
      reply.code(403).send({ error: "forbidden" });
      return;
    }
    const { rows } = await query(
      "UPDATE users SET tier = $1 WHERE id = $2 RETURNING id, email, tier",
      [tier, userId]
    );
    reply.send({ user: rows[0] });
  });
};

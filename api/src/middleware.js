import jwt from "jsonwebtoken";
import { query } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change";

export const authenticate = async (request, reply) => {
  const auth = request.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    return reply.code(401).send({ error: "missing_token" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const { rows } = await query(
      "SELECT id, email, role, tier, phone_verified FROM users WHERE id = $1",
      [payload.sub]
    );
    if (!rows[0]) {
      return reply.code(401).send({ error: "invalid_user" });
    }
    request.user = rows[0];
  } catch (err) {
    return reply.code(401).send({ error: "invalid_token" });
  }
};

export const requireRole = (roles) => async (request, reply) => {
  if (!request.user) {
    return reply.code(401).send({ error: "missing_user" });
  }
  if (!roles.includes(request.user.role)) {
    return reply.code(403).send({ error: "forbidden" });
  }
};

import { query, withClient } from "../db.js";

export const registerCreatorRoutes = (app) => {
  app.post("/creator/apply", async (request, reply) => {
    const { displayName } = request.body || {};
    if (!displayName) {
      reply.code(400).send({ error: "missing_display_name" });
      return;
    }

    const { rows: creatorRows } = await query(
      "SELECT id FROM creators WHERE user_id = $1",
      [request.user.id]
    );

    const creatorId = creatorRows[0]?.id || (await query(
      "INSERT INTO creators (user_id, display_name) VALUES ($1, $2) RETURNING id",
      [request.user.id, displayName]
    )).rows[0].id;

    const { rows } = await query(
      "INSERT INTO creator_applications (user_id, status) VALUES ($1, 'pending') RETURNING id, status",
      [request.user.id]
    );

    reply.send({ application: rows[0], creatorId });
  });

  app.post("/creator/submit-id", async (request, reply) => {
    const { applicationId, idDocumentUrl } = request.body || {};
    if (!applicationId || !idDocumentUrl) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }

    const { rows } = await query(
      "UPDATE creator_applications SET id_document_url = $1 WHERE id = $2 RETURNING id, status, id_document_url",
      [idDocumentUrl, applicationId]
    );
    reply.send({ application: rows[0] });
  });

  app.post("/creator/upload", async (request, reply) => {
    const { title, description, type, hlsUrl, coverUrl, durationSeconds, premium } = request.body || {};
    if (!title || !type || !hlsUrl) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }

    const { rows: creatorRows } = await query(
      "SELECT id, verified FROM creators WHERE user_id = $1",
      [request.user.id]
    );
    const creator = creatorRows[0];
    if (!creator) {
      reply.code(403).send({ error: "creator_not_found" });
      return;
    }

    const status = creator.verified ? "published" : "pending_review";

    const { rows } = await query(
      "INSERT INTO assets (creator_id, type, title, description, premium, hls_url, cover_url, duration_seconds, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, status",
      [creator.id, type, title, description || null, premium ?? false, hlsUrl, coverUrl || null, durationSeconds || null, status]
    );

    reply.send({ asset: rows[0] });
  });

  app.post("/creator/verify", async (request, reply) => {
    const { userId } = request.body || {};
    if (!userId) {
      reply.code(400).send({ error: "missing_user_id" });
      return;
    }

    await withClient(async (client) => {
      const creator = await client.query("SELECT id FROM creators WHERE user_id = $1", [userId]);
      if (!creator.rows[0]) {
        await client.query("INSERT INTO creators (user_id, display_name, verified) VALUES ($1, $2, true)", [userId, "Verified Creator"]);
      } else {
        await client.query("UPDATE creators SET verified = true WHERE user_id = $1", [userId]);
      }
    });

    reply.send({ ok: true });
  });
};

import { query } from "../db.js";

export const registerCatalogRoutes = (app) => {
  app.get("/catalog/home", async (request, reply) => {
    const { rows } = await query(
      "SELECT id, type, title, description, premium, hls_url, cover_url, duration_seconds FROM assets WHERE status = 'published' ORDER BY created_at ASC"
    );

    const albums = rows.filter((row) => row.type === "album");
    const episodes = rows.filter((row) => row.type === "episode");

    reply.send({
      featured: [
        { title: "Equity Uprise Studio", items: rows }
      ],
      continue: [],
      trending: rows.slice(0, 6),
      becauseYouWatched: [],
      albums,
      episodes
    });
  });

  app.get("/catalog/assets/:id", async (request, reply) => {
    const { id } = request.params;
    const { rows } = await query(
      "SELECT id, type, title, description, premium, hls_url, cover_url, duration_seconds FROM assets WHERE id = $1",
      [id]
    );
    if (!rows[0]) {
      reply.code(404).send({ error: "not_found" });
      return;
    }
    reply.send({ asset: rows[0] });
  });

  app.post("/events", async (request, reply) => {
    const { userId, assetId, eventType, clientEventId, payload } = request.body || {};
    if (!userId || !eventType || !clientEventId) {
      reply.code(400).send({ error: "missing_fields" });
      return;
    }
    await query(
      "INSERT INTO events (user_id, asset_id, event_type, client_event_id, ip, user_agent, payload) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [
        userId,
        assetId || null,
        eventType,
        clientEventId,
        request.ip,
        request.headers["user-agent"] || null,
        payload || {}
      ]
    );
    reply.send({ ok: true });
  });
};

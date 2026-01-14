import { query, withClient } from "../db.js";

const toCsv = (rows) => {
  if (!rows.length) {
    return "";
  }
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((key) => JSON.stringify(row[key] ?? "")).join(","));
  }
  return lines.join("\n");
};

const logAudit = async (client, actorUserId, action, targetType, targetId, metadata = {}) => {
  await client.query(
    "INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, metadata) VALUES ($1, $2, $3, $4, $5)",
    [actorUserId, action, targetType, targetId, metadata]
  );
};

export const registerAdminRoutes = (app) => {
  app.get("/admin/reports/export", async (request, reply) => {
    const days = Number(request.query.days || 7);
    const { rows } = await query(
      "SELECT id, user_id, asset_id, event_type, client_event_id, ip, user_agent, payload, created_at FROM events WHERE created_at >= NOW() - ($1 || ' days')::interval ORDER BY created_at DESC",
      [days]
    );
    const csv = toCsv(rows);
    reply.header("Content-Type", "text/csv");
    reply.send(csv);
  });

  app.get("/admin/creators/pending", async (request, reply) => {
    const { rows } = await query(
      "SELECT id, user_id, status, id_document_url, created_at FROM creator_applications WHERE status = 'pending' ORDER BY created_at ASC"
    );
    reply.send({ applications: rows });
  });

  app.post("/admin/creators/:id/verify", async (request, reply) => {
    const { id } = request.params;
    await withClient(async (client) => {
      await client.query(
        "UPDATE creator_applications SET status = 'verified', reviewed_by = $1, reviewed_at = NOW() WHERE id = $2",
        [request.user.id, id]
      );
      const application = await client.query(
        "SELECT user_id FROM creator_applications WHERE id = $1",
        [id]
      );
      if (application.rows[0]) {
        await client.query(
          "UPDATE creators SET verified = true WHERE user_id = $1",
          [application.rows[0].user_id]
        );
      }
      await logAudit(client, request.user.id, "creator_verified", "creator_application", id, {});
    });
    reply.send({ ok: true });
  });

  app.post("/admin/assets/:id/approve", async (request, reply) => {
    const { id } = request.params;
    await withClient(async (client) => {
      await client.query(
        "UPDATE assets SET status = 'published' WHERE id = $1",
        [id]
      );
      await logAudit(client, request.user.id, "asset_published", "asset", id, {});
    });
    reply.send({ ok: true });
  });
};

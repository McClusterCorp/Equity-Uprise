import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerCatalogRoutes } from "./routes/catalog.js";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerCreatorRoutes } from "./routes/creator.js";
import { authenticate, requireRole } from "./middleware.js";

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });

app.get("/health", async () => ({ ok: true }));

registerAuthRoutes(app);

app.register(async (protectedApp) => {
  protectedApp.addHook("preHandler", authenticate);
  registerCatalogRoutes(protectedApp);

  protectedApp.get("/session/me", async (request) => ({ user: request.user }));

  registerCreatorRoutes(protectedApp);
});

app.register(async (adminApp) => {
  adminApp.addHook("preHandler", authenticate);
  adminApp.addHook("preHandler", requireRole(["moderator", "super_admin"]));
  registerAdminRoutes(adminApp);
});

const port = Number(process.env.PORT || 8080);
app.listen({ port, host: "0.0.0.0" });

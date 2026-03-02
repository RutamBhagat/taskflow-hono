import { Hono } from "hono";
import { logger } from "hono/logger";

import { createCorsMiddleware } from "./middleware/cors";
import { apiRoutes } from "./routes/api";

export function createApp() {
  const app = new Hono();

  app.use(logger());
  app.use("/*", createCorsMiddleware());

  app.route("/api", apiRoutes);

  app.get("/", (c) => {
    return c.text("OK");
  });

  return app;
}

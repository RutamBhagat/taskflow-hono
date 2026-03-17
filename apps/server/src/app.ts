import { Hono } from "hono";
import { requestId } from "hono/request-id";

import { createCorsMiddleware } from "./middleware/cors";
import { requestLogger } from "./middleware/request-logger";
import { apiRoutes } from "./routes/api";
import { type AppEnv, logger } from "./logger";

export function createApp() {
  const app = new Hono<AppEnv>();

  app.use("*", requestId());
  app.use("*", requestLogger);
  app.use("/*", createCorsMiddleware());

  app.route("/api", apiRoutes);

  app.notFound((c) => {
    logger
      .child({
        requestId: c.get("requestId"),
        method: c.req.method,
        path: c.req.path,
      })
      .warn({ status: 404 }, "route not found");

    return c.json({ error: "not found" }, 404);
  });

  app.onError((error, c) => {
    logger
      .child({
        requestId: c.get("requestId"),
        method: c.req.method,
        path: c.req.path,
      })
      .error({ err: error, status: 500 }, "request failed");

    return c.json({ error: "internal server error" }, 500);
  });

  app.get("/", (c) => {
    return c.text("OK");
  });

  return app;
}

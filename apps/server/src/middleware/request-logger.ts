import { createMiddleware } from "hono/factory";

import { type AppEnv, logger } from "@/logger";

export const requestLogger = createMiddleware<AppEnv>(async (c, next) => {
  const requestLogger = logger.child({
    requestId: c.get("requestId"),
    method: c.req.method,
    path: c.req.path,
  });

  c.set("logger", requestLogger);

  const startedAt = performance.now();

  requestLogger.info("request started");

  try {
    await next();
  } finally {
    const durationMs = Number((performance.now() - startedAt).toFixed(2));

    requestLogger.info(
      {
        status: c.res.status,
        duration_ms: durationMs,
      },
      "request completed",
    );
  }
});

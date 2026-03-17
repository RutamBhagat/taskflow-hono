import { serve } from "@hono/node-server";
import { closeDb } from "@taskflow-hono/db";

import { createApp } from "./app";
import { logger } from "./logger";

const app = createApp();
const port = 4000;

const server = serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    logger.info(
      {
        port: info.port,
        url: `http://localhost:${info.port}`,
      },
      "server started",
    );
  },
);

process.once("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, "failed to close HTTP server");
      process.exit(1);
    }

    try {
      await closeDb();
      logger.info("database pool closed");
      process.exit(0);
    } catch (dbError) {
      logger.error({ err: dbError }, "failed to close database pool");
      process.exit(1);
    }
  });
});

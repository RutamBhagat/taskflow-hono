import { serve } from "@hono/node-server";
import { closeDb } from "@taskflow-hono/db";

import { createApp } from "./app";

const app = createApp();

const server = serve(
  {
    fetch: app.fetch,
    port: 4000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);

process.once("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");

  server.close(async (error) => {
    if (error) {
      console.error("Failed to close HTTP server", error);
      process.exit(1);
    }

    try {
      await closeDb();
      process.exit(0);
    } catch (dbError) {
      console.error("Failed to close database pool", dbError);
      process.exit(1);
    }
  });
});

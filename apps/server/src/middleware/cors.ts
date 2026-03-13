import { env } from "@taskflow-hono/env/server";
import { cors } from "hono/cors";

export function createCorsMiddleware() {
  return cors({
    origin: env.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    credentials: true,
  });
}

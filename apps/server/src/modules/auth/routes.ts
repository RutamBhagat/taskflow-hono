import { auth } from "@taskflow-hono/auth";
import { Hono } from "hono";

import { type AppEnv } from "@/logger";

const authRoutes = new Hono<AppEnv>();

authRoutes.on(["POST", "GET"], "/*", (c) => {
  return auth.handler(c.req.raw);
});

export { authRoutes };

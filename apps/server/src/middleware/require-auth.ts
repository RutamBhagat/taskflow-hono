import { auth } from "@taskflow-hono/auth";
import { createMiddleware } from "hono/factory";

import { type AppEnv } from "@/logger";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ error: "unauthorized" }, 401);
  }

  c.set("user", session.user);
  c.set("session", session.session);
  c.set("logger", c.var.logger.child({ userId: session.user.id }));

  await next();
});

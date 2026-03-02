import { Hono } from "hono";

import { authRoutes } from "../modules/auth/routes";

const apiRoutes = new Hono();

apiRoutes.route("/auth", authRoutes);

export { apiRoutes };

import { Hono } from "hono";

import { authRoutes } from "../modules/auth/routes";
import { projectRoutes } from "../modules/projects/routes";

const apiRoutes = new Hono();

apiRoutes.route("/auth", authRoutes);
apiRoutes.route("/projects", projectRoutes);

export { apiRoutes };

import { Hono } from "hono";

import { authRoutes } from "../modules/auth/routes";
import { projectRoutes } from "../modules/projects/routes";
import { taskRoutes } from "../modules/tasks/routes";

const apiRoutes = new Hono();

apiRoutes.route("/auth", authRoutes);
apiRoutes.route("/projects", projectRoutes);
apiRoutes.route("/tasks", taskRoutes);

export { apiRoutes };

import { type AuthVariables } from "@taskflow-hono/auth";
import { db, desc, eq, or } from "@taskflow-hono/db";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { requireAuth } from "@/middleware/require-auth";

const projectRoutes = new Hono<{
  Variables: AuthVariables;
}>();

projectRoutes.get("/", requireAuth, async (c) => {
  const user = c.var.user;

  const projects = await db
    .selectDistinct({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    })
    .from(project)
    .leftJoin(task, eq(task.projectId, project.id))
    .where(
      or(eq(project.ownerId, user.id), eq(task.creatorId, user.id), eq(task.assigneeId, user.id)),
    )
    .orderBy(desc(project.createdAt));

  return c.json({ projects });
});

export { projectRoutes };

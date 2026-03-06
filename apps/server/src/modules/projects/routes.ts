import { type AuthVariables } from "@taskflow-hono/auth";
import { zValidator } from "@hono/zod-validator";
import { and, db, desc, eq, exists, or, sql } from "@taskflow-hono/db";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { requireAuth } from "@/middleware/require-auth";
import { createProjectSchema } from "./schemas";

const projectRoutes = new Hono<{
  Variables: AuthVariables;
}>();

projectRoutes.get("/", requireAuth, async (c) => {
  const user = c.var.user;

  // checks if current project has a task involving this user
  const projectWithUserTask = db
    .select({ id: sql`1` })
    .from(task)
    .where(
      and(
        eq(task.projectId, project.id),
        or(eq(task.creatorId, user.id), eq(task.assigneeId, user.id)),
      ),
    );

  // returns projects the user owns or can access through one of their tasks
  const projects = await db
    .select({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    })
    .from(project)
    .where(or(eq(project.ownerId, user.id), exists(projectWithUserTask)))
    .orderBy(desc(project.createdAt));

  return c.json({ projects });
});

projectRoutes.post("/", requireAuth, zValidator("json", createProjectSchema), async (c) => {
  const user = c.var.user;
  const body = c.req.valid("json");

  const [createdProject] = await db
    .insert(project)
    .values({
      name: body.name,
      description: body.description ?? null,
      ownerId: user.id,
    })
    .returning({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    });

  return c.json({ project: createdProject }, 201);
});

export { projectRoutes };

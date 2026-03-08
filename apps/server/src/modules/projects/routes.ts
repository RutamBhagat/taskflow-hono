import { type AuthVariables } from "@taskflow-hono/auth";
import { zValidator } from "@hono/zod-validator";
import { and, db, desc, eq, exists, or, sql } from "@taskflow-hono/db";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { requireAuth } from "@/middleware/require-auth";
import { createProjectSchema, updateProjectSchema } from "./schemas";

const projectRoutes = new Hono<{
  Variables: AuthVariables;
}>();

function getProjectAccessCondition(userId: string) {
  // checks if current project has a task involving this user
  const projectWithUserTask = db
    .select({ id: sql`1` })
    .from(task)
    .where(
      and(
        eq(task.projectId, project.id),
        or(eq(task.creatorId, userId), eq(task.assigneeId, userId)),
      ),
    );

  return or(eq(project.ownerId, userId), exists(projectWithUserTask));
}

projectRoutes.get("/", requireAuth, async (c) => {
  const user = c.var.user;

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
    .where(getProjectAccessCondition(user.id))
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

projectRoutes.get("/:id", requireAuth, async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");

  const [projectDetails] = await db
    .select({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    })
    .from(project)
    .where(and(eq(project.id, projectId), getProjectAccessCondition(user.id)));

  if (!projectDetails) {
    return c.json({ message: "Project not found" }, 404);
  }

  const tasks = await db
    .select({
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      project_id: task.projectId,
      creator_id: task.creatorId,
      assignee_id: task.assigneeId,
      due_date: task.dueDate,
      created_at: task.createdAt,
      updated_at: task.updatedAt,
    })
    .from(task)
    .where(eq(task.projectId, projectId))
    .orderBy(desc(task.createdAt));

  return c.json({
    ...projectDetails,
    tasks,
  });
});

projectRoutes.patch("/:id", requireAuth, zValidator("json", updateProjectSchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const body = c.req.valid("json");

  const [updatedProject] = await db
    .update(project)
    .set({
      name: body.name,
      description: body.description,
    })
    .where(and(eq(project.id, projectId), eq(project.ownerId, user.id)))
    .returning({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    });

  if (!updatedProject) {
    return c.json({ message: "Project not found" }, 404);
  }

  return c.json({ project: updatedProject });
});

export { projectRoutes };

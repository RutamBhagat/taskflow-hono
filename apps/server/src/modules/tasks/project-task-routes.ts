import { zValidator } from "@hono/zod-validator";
import { and, db, desc, eq, or } from "@taskflow-hono/db";
import { user as authUser } from "@taskflow-hono/db/schema/auth";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { type AppEnv } from "@/logger";
import { requireAuth } from "@/middleware/require-auth";
import { taskResponseFields } from "./repository";
import { createProjectTaskSchema, listProjectTasksQuerySchema } from "./schemas";

const taskRoutes = new Hono<AppEnv>();

taskRoutes.get("/", requireAuth, zValidator("query", listProjectTasksQuerySchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const query = c.req.valid("query");
  const offset = (query.page - 1) * query.limit;

  if (!projectId) {
    return c.json({ error: "not found" }, 404);
  }

  const [existingProject] = await db
    .select({
      id: project.id,
      ownerId: project.ownerId,
    })
    .from(project)
    .where(eq(project.id, projectId));

  if (!existingProject) {
    return c.json({ error: "not found" }, 404);
  }

  const canAccessProject = existingProject.ownerId === user.id;

  if (!canAccessProject) {
    const [userProjectTask] = await db
      .select({ id: task.id })
      .from(task)
      .where(
        and(
          eq(task.projectId, projectId),
          or(eq(task.creatorId, user.id), eq(task.assigneeId, user.id)),
        ),
      );

    if (!userProjectTask) {
      return c.json({ error: "forbidden" }, 403);
    }
  }

  const tasks = await db
    .select(taskResponseFields)
    .from(task)
    .where(
      and(
        eq(task.projectId, projectId),
        query.status ? eq(task.status, query.status) : undefined,
        query.assignee ? eq(task.assigneeId, query.assignee) : undefined,
      ),
    )
    .orderBy(desc(task.createdAt))
    .limit(query.limit)
    .offset(offset);

  return c.json({ tasks });
});

taskRoutes.post("/", requireAuth, zValidator("json", createProjectTaskSchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const body = c.req.valid("json");

  if (!projectId) {
    return c.json({ error: "not found" }, 404);
  }

  const [existingProject] = await db
    .select({
      id: project.id,
      ownerId: project.ownerId,
    })
    .from(project)
    .where(eq(project.id, projectId));

  if (!existingProject) {
    return c.json({ error: "not found" }, 404);
  }

  const canAccessProject = existingProject.ownerId === user.id;

  if (!canAccessProject) {
    const [userProjectTask] = await db
      .select({ id: task.id })
      .from(task)
      .where(
        and(
          eq(task.projectId, projectId),
          or(eq(task.creatorId, user.id), eq(task.assigneeId, user.id)),
        ),
      );

    if (!userProjectTask) {
      return c.json({ error: "forbidden" }, 403);
    }
  }

  if (body.assignee_id) {
    const [existingAssignee] = await db
      .select({ id: authUser.id })
      .from(authUser)
      .where(eq(authUser.id, body.assignee_id));

    if (!existingAssignee) {
      return c.json(
        {
          error: "validation failed",
          formErrors: [],
          fieldErrors: {
            assignee_id: ["Assignee not found"],
          },
        },
        400,
      );
    }
  }

  const [createdTask] = await db
    .insert(task)
    .values({
      title: body.title,
      description: body.description ?? null,
      status: body.status ?? "todo",
      priority: body.priority ?? "medium",
      projectId,
      creatorId: user.id,
      assigneeId: body.assignee_id ?? null,
      dueDate: body.due_date ?? null,
    })
    .returning(taskResponseFields);

  return c.json(createdTask, 201);
});

export { taskRoutes };

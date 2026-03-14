import { type AuthVariables } from "@taskflow-hono/auth";
import { zValidator } from "@hono/zod-validator";
import { and, db, desc, eq } from "@taskflow-hono/db";
import { user as authUser } from "@taskflow-hono/db/schema/auth";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { requireAuth } from "@/middleware/require-auth";
import { getPagination } from "../pagination";
import { getProjectAccessCondition } from "../projects/repository";
import { taskResponseFields } from "./repository";
import { createProjectTaskSchema, listProjectTasksQuerySchema } from "./schemas";

const taskRoutes = new Hono<{
  Variables: AuthVariables;
}>();

taskRoutes.get("/", requireAuth, zValidator("query", listProjectTasksQuerySchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const query = c.req.valid("query");
  const pagination = getPagination(query);

  if (!projectId) {
    return c.json({ error: "not found" }, 404);
  }

  const [existingProject] = await db
    .select({ id: project.id })
    .from(project)
    .where(and(eq(project.id, projectId), getProjectAccessCondition(user.id)));

  if (!existingProject) {
    return c.json({ error: "not found" }, 404);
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
    .limit(pagination.limit)
    .offset(pagination.offset);

  return c.json({
    page: pagination.page,
    limit: pagination.limit,
    tasks,
  });
});

taskRoutes.post("/", requireAuth, zValidator("json", createProjectTaskSchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const body = c.req.valid("json");

  if (!projectId) {
    return c.json({ error: "not found" }, 404);
  }

  const [existingProject] = await db
    .select({ id: project.id })
    .from(project)
    .where(and(eq(project.id, projectId), getProjectAccessCondition(user.id)));

  if (!existingProject) {
    return c.json({ error: "not found" }, 404);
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

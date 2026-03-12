import { type AuthVariables } from "@taskflow-hono/auth";
import { zValidator } from "@hono/zod-validator";
import { and, db, eq } from "@taskflow-hono/db";
import { user as authUser } from "@taskflow-hono/db/schema/auth";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { requireAuth } from "@/middleware/require-auth";
import { getProjectAccessCondition } from "../projects/repository";
import { taskResponseFields } from "./repository";
import { updateTaskSchema } from "./schemas";

const taskRoutes = new Hono<{
  Variables: AuthVariables;
}>();

taskRoutes.patch("/:id", requireAuth, zValidator("json", updateTaskSchema), async (c) => {
  const user = c.var.user;
  const taskId = c.req.param("id");
  const body = c.req.valid("json");

  const [existingTask] = await db
    .select({
      id: task.id,
      projectId: task.projectId,
    })
    .from(task)
    .where(eq(task.id, taskId));

  if (!existingTask) {
    return c.json({ error: "not found" }, 404);
  }

  const [accessibleProject] = await db
    .select({ id: project.id })
    .from(project)
    .where(and(eq(project.id, existingTask.projectId), getProjectAccessCondition(user.id)));

  if (!accessibleProject) {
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

  const [updatedTask] = await db
    .update(task)
    .set({
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      assigneeId: body.assignee_id,
      dueDate: body.due_date,
    })
    .where(eq(task.id, taskId))
    .returning(taskResponseFields);

  return c.json(updatedTask);
});

taskRoutes.delete("/:id", requireAuth, async (c) => {
  const user = c.var.user;
  const taskId = c.req.param("id");

  const [existingTask] = await db
    .select({
      id: task.id,
      creatorId: task.creatorId,
      projectOwnerId: project.ownerId,
    })
    .from(task)
    .innerJoin(project, eq(project.id, task.projectId))
    .where(eq(task.id, taskId));

  if (!existingTask) {
    return c.json({ error: "not found" }, 404);
  }

  const canDeleteTask =
    existingTask.projectOwnerId === user.id || existingTask.creatorId === user.id;

  if (!canDeleteTask) {
    return c.json({ error: "forbidden" }, 403);
  }

  await db.delete(task).where(eq(task.id, taskId));

  return new Response(null, { status: 204 });
});

export { taskRoutes };

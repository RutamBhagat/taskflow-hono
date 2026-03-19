import { zValidator } from "@hono/zod-validator";
import { and, db, desc, eq, or, sql } from "@taskflow-hono/db";
import { user as authUser } from "@taskflow-hono/db/schema/auth";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";
import { Hono } from "hono";

import { type AppEnv } from "@/logger";
import { requireAuth } from "@/middleware/require-auth";
import { getProjectAccessCondition } from "./repository";
import { createProjectSchema, listProjectsQuerySchema, updateProjectSchema } from "./schemas";
import { taskRoutes } from "../tasks/project-task-routes";

const projectRoutes = new Hono<AppEnv>();

projectRoutes.route("/:id/tasks", taskRoutes);

projectRoutes.get("/", requireAuth, zValidator("query", listProjectsQuerySchema), async (c) => {
  const user = c.var.user;
  const query = c.req.valid("query");
  const offset = (query.page - 1) * query.limit;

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
    .orderBy(desc(project.createdAt))
    .limit(query.limit)
    .offset(offset);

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

  return c.json(createdProject, 201);
});

projectRoutes.get("/:id/stats", requireAuth, async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");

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
      )
      .limit(1);

    if (!userProjectTask) {
      return c.json({ error: "forbidden" }, 403);
    }
  }

  const statusCounts = await db
    .select({
      status: task.status,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(task)
    .where(eq(task.projectId, projectId))
    .groupBy(task.status);

  const countsByStatus = {
    todo: 0,
    in_progress: 0,
    done: 0,
  };

  for (const statusCount of statusCounts) {
    countsByStatus[statusCount.status] = statusCount.count;
  }

  const assigneeCounts = await db
    .select({
      assignee_id: task.assigneeId,
      assignee_name: authUser.name,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(task)
    .leftJoin(authUser, eq(authUser.id, task.assigneeId))
    .where(eq(task.projectId, projectId))
    .groupBy(task.assigneeId, authUser.name);

  const countsByAssignee = assigneeCounts
    .map((assigneeCount) => ({
      assignee_id: assigneeCount.assignee_id,
      assignee_name: assigneeCount.assignee_name,
      count: assigneeCount.count,
    }))
    .sort((left, right) => right.count - left.count);

  return c.json({
    project_id: projectId,
    counts_by_status: countsByStatus,
    counts_by_assignee: countsByAssignee,
  });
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
      ownerId: project.ownerId,
    })
    .from(project)
    .where(eq(project.id, projectId));

  if (!projectDetails) {
    return c.json({ error: "not found" }, 404);
  }

  const canAccessProject = projectDetails.ownerId === user.id;

  if (!canAccessProject) {
    const [userProjectTask] = await db
      .select({ id: task.id })
      .from(task)
      .where(
        and(
          eq(task.projectId, projectId),
          or(eq(task.creatorId, user.id), eq(task.assigneeId, user.id)),
        ),
      )
      .limit(1);

    if (!userProjectTask) {
      return c.json({ error: "forbidden" }, 403);
    }
  }

  const tasks = await db
    .select({
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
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
    id: projectDetails.id,
    name: projectDetails.name,
    description: projectDetails.description,
    owner_id: projectDetails.owner_id,
    created_at: projectDetails.created_at,
    tasks,
  });
});

projectRoutes.patch("/:id", requireAuth, zValidator("json", updateProjectSchema), async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");
  const body = c.req.valid("json");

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

  if (existingProject.ownerId !== user.id) {
    return c.json({ error: "forbidden" }, 403);
  }

  const [updatedProject] = await db
    .update(project)
    .set({
      name: body.name,
      description: body.description,
    })
    .where(eq(project.id, projectId))
    .returning({
      id: project.id,
      name: project.name,
      description: project.description,
      owner_id: project.ownerId,
      created_at: project.createdAt,
    });

  return c.json(updatedProject);
});

projectRoutes.delete("/:id", requireAuth, async (c) => {
  const user = c.var.user;
  const projectId = c.req.param("id");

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

  if (existingProject.ownerId !== user.id) {
    return c.json({ error: "forbidden" }, 403);
  }

  await db.delete(project).where(eq(project.id, projectId));

  return new Response(null, { status: 204 });
});

export { projectRoutes };

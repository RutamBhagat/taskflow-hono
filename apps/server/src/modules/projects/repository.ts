import { and, db, eq, exists, or, sql } from "@taskflow-hono/db";
import { project } from "@taskflow-hono/db/schema/projects";
import { task } from "@taskflow-hono/db/schema/tasks";

export function getProjectAccessCondition(userId: string) {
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

import { relations } from "drizzle-orm";

import { user } from "./auth";
import { project } from "./projects";
import { task } from "./tasks";

export const projectRelations = relations(project, ({ one, many }) => ({
  owner: one(user, {
    fields: [project.ownerId],
    references: [user.id],
  }),
  tasks: many(task),
}));

export const taskRelations = relations(task, ({ one }) => ({
  project: one(project, {
    fields: [task.projectId],
    references: [project.id],
  }),
  creator: one(user, {
    fields: [task.creatorId],
    references: [user.id],
    relationName: "createdTasks",
  }),
  assignee: one(user, {
    fields: [task.assigneeId],
    references: [user.id],
    relationName: "assignedTasks",
  }),
}));

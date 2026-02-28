import { date, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { user } from "./auth";
import { project } from "./projects";
import { taskPriority, taskStatus } from "./task-enums";

export const task = pgTable(
  "task",
  {
    id: uuid().defaultRandom().primaryKey(),
    title: text().notNull(),
    description: text(),
    status: taskStatus().default("todo").notNull(),
    priority: taskPriority().default("medium").notNull(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    creatorId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assigneeId: text().references(() => user.id, { onDelete: "set null" }),
    dueDate: date(),
    createdAt: timestamp().defaultNow().notNull(),
    updatedAt: timestamp()
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("task_project_id_idx").on(table.projectId),
    index("task_creator_id_idx").on(table.creatorId),
    index("task_assignee_id_idx").on(table.assigneeId),
    index("task_status_idx").on(table.status),
  ],
);

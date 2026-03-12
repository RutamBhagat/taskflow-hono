import { task } from "@taskflow-hono/db/schema/tasks";

export const taskResponseFields = {
  id: task.id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  creator_id: task.creatorId,
  assignee_id: task.assigneeId,
  due_date: task.dueDate,
  created_at: task.createdAt,
  updated_at: task.updatedAt,
};

import { z } from "zod";

export const listProjectTasksQuerySchema = z.object({
  assignee: z.string().trim().min(1).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
});

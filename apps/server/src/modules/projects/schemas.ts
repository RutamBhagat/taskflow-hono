import { z } from "zod";

import { paginationQuerySchema } from "../pagination";

export const listProjectsQuerySchema = paginationQuerySchema;

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  description: z.string().trim().optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1, "Project name is required").optional(),
    description: z.string().trim().optional(),
  })
  .refine((value) => value.name !== undefined || value.description !== undefined, {
    message: "At least one field is required",
  });

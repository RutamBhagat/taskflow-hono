import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function getPagination(query: z.infer<typeof paginationQuerySchema>) {
  return {
    page: query.page,
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  };
}

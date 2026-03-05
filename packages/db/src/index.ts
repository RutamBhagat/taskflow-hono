import { env } from "@taskflow-hono/env/server";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

export { and, desc, eq, exists, or, sql } from "drizzle-orm";

export function createDb() {
  return drizzle(env.DATABASE_URL, { casing: "snake_case", schema });
}

export const db = createDb();

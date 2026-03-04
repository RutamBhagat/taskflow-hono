import { env } from "@taskflow-hono/env/server";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

export { desc, eq, or } from "drizzle-orm";

export function createDb() {
  return drizzle(env.DATABASE_URL, { casing: "snake_case", schema });
}

export const db = createDb();

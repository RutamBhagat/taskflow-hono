import { env } from "@taskflow-hono/env/server";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export { and, desc, eq, exists, or, sql } from "drizzle-orm";

const pool = new Pool({
  connectionString: env.DATABASE_URL,
});

export function createDb() {
  return drizzle(pool, { casing: "snake_case", schema });
}

export async function closeDb() {
  await pool.end();
}

export const db = createDb();

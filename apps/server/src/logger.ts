import type { AuthVariables } from "@taskflow-hono/auth";
import type { RequestIdVariables } from "hono/request-id";
import pino, { type Logger } from "pino";

export type AppVariables = AuthVariables &
  RequestIdVariables & {
    logger: Logger;
  };

export type AppEnv = {
  Variables: AppVariables;
};

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  timestamp: pino.stdTimeFunctions.isoTime,
}).child({
  service: "taskflow-server",
});

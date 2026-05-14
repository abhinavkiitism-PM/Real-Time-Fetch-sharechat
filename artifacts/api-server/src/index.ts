import app from "./app";
import { logger } from "./lib/logger";
import { prewarmCache } from "./lib/trends-pipeline";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Pre-warm cache in background so first user request is instant
  prewarmCache().catch((e) => logger.warn({ err: e }, "Prewarm error"));
});

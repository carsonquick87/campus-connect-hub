import { initializeDatabase, isPostgresEnabled } from "./data/postgres.js";
import { env } from "./config/env.js";
import { createApp } from "./app.js";

const server = createApp();

await initializeDatabase();

server.listen(env.port, () => {
  const mode = isPostgresEnabled() ? "postgres" : "in-memory";
  console.log(`Server running on http://localhost:${env.port} using ${mode} storage`);
});

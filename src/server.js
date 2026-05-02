import { env } from "./config/env.js";
import { createApp } from "./app.js";

const server = createApp();

server.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port} using local JSON storage`);
});

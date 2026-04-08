import http from "http";

import { routeRequest } from "./routes/index.js";

export const createApp = () => http.createServer((req, res) => routeRequest(req, res));

import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import { login, register } from "../controllers/auth-controller.js";
import { deleteEvent, getEvent, getEvents, postEvent } from "../controllers/event-controller.js";
import { getNotifications } from "../controllers/notification-controller.js";
import {
  getOrganization,
  getOrganizations,
  postOrganization,
} from "../controllers/organization-controller.js";
import { getSubscriptions, postSubscription } from "../controllers/subscription-controller.js";
import { getAuthenticatedUser } from "../middleware/auth.js";
import { notFound, parseJsonBody, sendJson, sendText } from "../utils/http.js";
import { ValidationError } from "../utils/validation.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../../public");

const staticFiles = {
  "/": { file: "index.html", contentType: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", contentType: "text/css; charset=utf-8" },
  "/app.js": { file: "app.js", contentType: "application/javascript; charset=utf-8" },
};

const routes = [
  {
    method: "GET",
    pattern: /^\/health$/,
    handler: async () => ({ status: "ok", service: "campus-connect-hub-backend" }),
  },
  { method: "POST", pattern: /^\/register$/, handler: async ({ body }) => register(body) },
  { method: "POST", pattern: /^\/login$/, handler: async ({ body }) => login(body) },
  {
    method: "GET",
    pattern: /^\/organizations$/,
    handler: async ({ query }) => getOrganizations(query),
  },
  {
    method: "GET",
    pattern: /^\/organizations\/(?<organizationId>\d+)$/,
    handler: async ({ params }) => getOrganization(Number.parseInt(params.organizationId, 10)),
  },
  {
    method: "POST",
    pattern: /^\/organizations$/,
    handler: async ({ body, currentUser }) => postOrganization(body, currentUser),
  },
  {
    method: "GET",
    pattern: /^\/events$/,
    handler: async ({ query, currentUser }) => getEvents(query, currentUser),
  },
  {
    method: "GET",
    pattern: /^\/events\/(?<eventId>\d+)$/,
    handler: async ({ params }) => {
      const event = await getEvent(Number.parseInt(params.eventId, 10));
      return event ?? null;
    },
  },
  {
    method: "POST",
    pattern: /^\/events$/,
    handler: async ({ body, currentUser }) => postEvent(body, currentUser),
  },
  {
    method: "DELETE",
    pattern: /^\/events\/(?<eventId>\d+)$/,
    handler: async ({ params, body, currentUser }) =>
      deleteEvent(Number.parseInt(params.eventId, 10), body, currentUser),
  },
  {
    method: "POST",
    pattern: /^\/subscribe$/,
    handler: async ({ body, currentUser }) => postSubscription(body, currentUser),
  },
  {
    method: "GET",
    pattern: /^\/subscriptions$/,
    handler: async ({ currentUser }) => getSubscriptions(currentUser),
  },
  {
    method: "GET",
    pattern: /^\/notifications$/,
    handler: async ({ currentUser }) => getNotifications(currentUser),
  },
];

export const routeRequest = async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);

    if (req.method === "GET" && staticFiles[url.pathname]) {
      const asset = staticFiles[url.pathname];
      const contents = await fs.readFile(path.join(publicDir, asset.file), "utf8");
      sendText(res, 200, contents, asset.contentType);
      return;
    }

    const route = routes.find(
      (candidate) => candidate.method === req.method && candidate.pattern.test(url.pathname),
    );

    if (!route) {
      notFound(res);
      return;
    }

    const params = route.pattern.exec(url.pathname)?.groups ?? {};
    const body = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)
      ? await parseJsonBody(req)
      : {};
    const currentUser = await getAuthenticatedUser(req);
    const result = await route.handler({
      body,
      params,
      currentUser,
      query: Object.fromEntries(url.searchParams),
    });

    if (result === null) {
      sendJson(res, 404, { error: "Not Found", message: "Requested resource was not found." });
      return;
    }

    sendJson(res, req.method === "POST" ? 201 : 200, result);
  } catch (error) {
    if (error instanceof SyntaxError) {
      sendJson(res, 400, { error: "Bad Request", message: "Request body must be valid JSON." });
      return;
    }

    if (error instanceof ValidationError) {
      sendJson(res, 400, {
        error: "Validation Error",
        message: error.message,
        details: error.details,
      });
      return;
    }

    if (error.message?.includes("token")) {
      sendJson(res, 401, { error: "Unauthorized", message: error.message });
      return;
    }

    sendJson(res, 500, { error: "Internal Server Error", message: "Unexpected server error." });
  }
};

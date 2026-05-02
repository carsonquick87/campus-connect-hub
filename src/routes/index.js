import fs from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

import {
  changeAccountPassword,
  getUsers,
  login,
  register,
  requestResetOtp,
  resetPassword,
  updateAccountInfo,
  uploadAccountAvatar,
} from "../controllers/auth-controller.js";
import { deleteEvent, getEvent, getEvents, postEvent } from "../controllers/event-controller.js";
import { getNotifications } from "../controllers/notification-controller.js";
import {
  deleteOrganizationAdmin,
  deleteOrganizationById,
  getOrganization,
  getOrganizations,
  postOrganization,
  postOrganizationAdmin,
  putOrganization,
} from "../controllers/organization-controller.js";
import { getSubscriptions, postSubscription } from "../controllers/subscription-controller.js";
import { getAuthenticatedUser } from "../middleware/auth.js";
import { notFound, parseJsonBody, sendJson, sendText } from "../utils/http.js";
import { ValidationError } from "../utils/validation.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../../public");
const uploadsDir = path.resolve(__dirname, "../../data/uploads");

const UPLOAD_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
};

const staticFiles = {
  "/": { file: "index.html", contentType: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", contentType: "text/css; charset=utf-8" },
  "/app.js": { file: "app.js", contentType: "application/javascript; charset=utf-8" },
  "/IU_Logo.png": { file: "IU_Logo.png", contentType: "image/png" },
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
    method: "POST",
    pattern: /^\/forgot-password\/request-otp$/,
    handler: async ({ body }) => requestResetOtp(body),
  },
  {
    method: "POST",
    pattern: /^\/forgot-password\/verify-otp$/,
    handler: async ({ body }) => resetPassword(body),
  },
  {
    method: "PUT",
    pattern: /^\/account$/,
    handler: async ({ body, currentUser }) => updateAccountInfo(body, currentUser),
  },
  {
    method: "PUT",
    pattern: /^\/account\/password$/,
    handler: async ({ body, currentUser }) => changeAccountPassword(body, currentUser),
  },
  {
    method: "POST",
    pattern: /^\/account\/avatar$/,
    handler: async ({ body, currentUser }) => uploadAccountAvatar(body, currentUser),
  },
  {
    method: "GET",
    pattern: /^\/users$/,
    handler: async ({ currentUser, query }) => getUsers(currentUser, query),
  },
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
    method: "DELETE",
    pattern: /^\/organizations\/(?<organizationId>\d+)$/,
    handler: async ({ params, currentUser }) =>
      deleteOrganizationById(Number.parseInt(params.organizationId, 10), currentUser),
  },
  {
    method: "PUT",
    pattern: /^\/organizations\/(?<organizationId>\d+)$/,
    handler: async ({ params, body, currentUser }) =>
      putOrganization(Number.parseInt(params.organizationId, 10), body, currentUser),
  },
  {
    method: "POST",
    pattern: /^\/organizations\/(?<organizationId>\d+)\/admins$/,
    handler: async ({ params, body, currentUser }) =>
      postOrganizationAdmin(Number.parseInt(params.organizationId, 10), body, currentUser),
  },
  {
    method: "DELETE",
    pattern: /^\/organizations\/(?<organizationId>\d+)\/admins\/(?<userId>\d+)$/,
    handler: async ({ params, currentUser }) =>
      deleteOrganizationAdmin(Number.parseInt(params.organizationId, 10), Number.parseInt(params.userId, 10), currentUser),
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
    pattern: /^\/(subscribe|follow)$/,
    handler: async ({ body, currentUser }) => postSubscription(body, currentUser),
  },
  {
    method: "GET",
    pattern: /^\/(subscriptions|follows)$/,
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

    if ((req.method === "GET" || req.method === "HEAD") && staticFiles[url.pathname]) {
      const asset = staticFiles[url.pathname];
      const assetPath = path.join(publicDir, asset.file);

      if (asset.contentType.startsWith("image/")) {
        const contents = await fs.readFile(assetPath);
        res.writeHead(200, { "Content-Type": asset.contentType, "Cache-Control": "public, max-age=3600" });
        res.end(req.method === "HEAD" ? undefined : contents);
      } else {
        const contents = await fs.readFile(assetPath, "utf8");
        if (req.method === "HEAD") {
          res.writeHead(200, { "Content-Type": asset.contentType });
          res.end();
        } else {
          sendText(res, 200, contents, asset.contentType);
        }
      }
      return;
    }

    // Serve uploaded avatar images.
    if (req.method === "GET" && url.pathname.startsWith("/uploads/")) {
      const filename = path.basename(url.pathname.slice("/uploads/".length));
      const filepath = path.join(uploadsDir, filename);

      // Path traversal guard — basename already strips directory separators,
      // but do a final containment check against the resolved uploads dir.
      if (!filepath.startsWith(uploadsDir) || !existsSync(filepath)) {
        sendJson(res, 404, { error: "Not Found", message: "File not found." });
        return;
      }

      const ext = path.extname(filename).slice(1).toLowerCase();
      const contentType = UPLOAD_MIME[ext] ?? "application/octet-stream";
      const contents = await fs.readFile(filepath);
      res.writeHead(200, { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000" });
      res.end(contents);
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

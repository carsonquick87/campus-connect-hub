import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import pg from "pg";

import { env } from "../config/env.js";

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const schemaPath = path.resolve(__dirname, "../../database/schema.sql");

let pool = null;
let initPromise = null;

export const isPostgresEnabled = () => Boolean(env.databaseUrl);

export const getPool = () => {
  if (!isPostgresEnabled()) {
    return null;
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false },
    });
  }

  return pool;
};

export const initializeDatabase = async () => {
  if (!isPostgresEnabled()) {
    return;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const sql = await fs.readFile(schemaPath, "utf8");
      await getPool().query(sql);
    })();
  }

  await initPromise;
};

export const query = async (text, params = []) => {
  await initializeDatabase();
  return getPool().query(text, params);
};

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = process.env.STORE_PATH
  ? path.resolve(process.cwd(), process.env.STORE_PATH)
  : path.resolve(__dirname, "../../data/store.json");

const tables = {
  users: [],
  organizations: [],
  events: [],
  subscriptions: [],
  follows: [],
  notifications: [],
};

const counters = {
  users: 1,
  organizations: 1,
  events: 1,
  subscriptions: 1,
  follows: 1,
  notifications: 1,
};

const clone = (value) => structuredClone(value);

const persist = () => {
  const dir = path.dirname(STORE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify({ tables, counters }, null, 2), "utf8");
};

const load = () => {
  if (!fs.existsSync(STORE_PATH)) return;
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const saved = JSON.parse(raw);
    for (const tableName of Object.keys(tables)) {
      if (Array.isArray(saved.tables?.[tableName])) {
        tables[tableName] = saved.tables[tableName];
      }
      if (Number.isInteger(saved.counters?.[tableName])) {
        counters[tableName] = saved.counters[tableName];
      }
    }
  } catch {
    // corrupted or unreadable file — start fresh
  }
};

load();

export const store = {
  list(tableName) {
    return clone(tables[tableName]);
  },
  get(tableName, predicate) {
    const record = tables[tableName].find(predicate);
    return record ? clone(record) : null;
  },
  insert(tableName, payload) {
    const record = {
      id: counters[tableName]++,
      createdAt: new Date().toISOString(),
      ...payload,
    };

    tables[tableName].push(record);
    persist();
    return clone(record);
  },
  update(tableName, predicate, updater) {
    const index = tables[tableName].findIndex(predicate);

    if (index === -1) {
      return null;
    }

    const current = tables[tableName][index];
    const next = {
      ...current,
      ...updater(clone(current)),
      updatedAt: new Date().toISOString(),
    };

    tables[tableName][index] = next;
    persist();
    return clone(next);
  },
  exists(tableName, predicate) {
    return tables[tableName].some(predicate);
  },
  remove(tableName, predicate) {
    const index = tables[tableName].findIndex(predicate);
    if (index === -1) return null;
    const [removed] = tables[tableName].splice(index, 1);
    persist();
    return clone(removed);
  },
  removeAll(tableName, predicate) {
    const removed = tables[tableName].filter(predicate).map(clone);
    tables[tableName] = tables[tableName].filter((record) => !predicate(record));
    persist();
    return removed;
  },
  reset() {
    for (const tableName of Object.keys(tables)) {
      tables[tableName] = [];
      counters[tableName] = 1;
    }
    persist();
  },
};

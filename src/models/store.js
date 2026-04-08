const tables = {
  users: [],
  organizations: [],
  events: [],
  subscriptions: [],
  notifications: [],
};

const counters = {
  users: 1,
  organizations: 1,
  events: 1,
  subscriptions: 1,
  notifications: 1,
};

const clone = (value) => structuredClone(value);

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
    return clone(next);
  },
  exists(tableName, predicate) {
    return tables[tableName].some(predicate);
  },
  reset() {
    for (const tableName of Object.keys(tables)) {
      tables[tableName] = [];
      counters[tableName] = 1;
    }
  },
};

import { store } from "../models/store.js";
import { query, isPostgresEnabled } from "./postgres.js";

const toCamel = (row) => {
  if (!row) {
    return null;
  }

  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
      value,
    ]),
  );
};

const mapRows = (rows) => rows.map((row) => toCamel(row));

const enrichOrganizationMemory = (organization) => {
  const followerCount = store
    .list("subscriptions")
    .filter((subscription) => subscription.organizationId === organization.id).length;
  const activeEventCount = store
    .list("events")
    .filter((event) => event.organizationId === organization.id && !event.removedAt).length;

  return {
    ...organization,
    followerCount,
    activeEventCount,
  };
};

const enrichEventMemory = (event) => {
  const organization = store.get("organizations", (entry) => entry.id === event.organizationId);

  return {
    ...event,
    organizationName: organization?.name ?? "Unknown organization",
  };
};

export const createUserRecord = async (user) => {
  if (!isPostgresEnabled()) {
    return store.insert("users", user);
  }

  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [user.name, user.email, user.passwordHash, user.role],
  );

  return {
    ...toCamel(result.rows[0]),
    firstName: user.firstName,
    lastName: user.lastName,
    name: user.name,
  };
};

export const findUserByEmail = async (email) => {
  if (!isPostgresEnabled()) {
    return store.get("users", (user) => user.email === email);
  }

  const result = await query(
    `SELECT id, name, email, password_hash, role, created_at
     FROM users
     WHERE email = $1`,
    [email],
  );

  const user = toCamel(result.rows[0]);

  if (!user) {
    return null;
  }

  return {
    ...user,
    firstName: user.name.split(" ").slice(0, -1).join(" ") || user.name,
    lastName: user.name.split(" ").slice(-1).join(""),
    passwordHash: user.passwordHash,
  };
};

export const findUserById = async (userId) => {
  if (!isPostgresEnabled()) {
    return store.get("users", (user) => user.id === userId);
  }

  const result = await query(
    `SELECT id, name, email, password_hash, role, created_at
     FROM users
     WHERE id = $1`,
    [userId],
  );

  const user = toCamel(result.rows[0]);

  if (!user) {
    return null;
  }

  return {
    ...user,
    firstName: user.name.split(" ").slice(0, -1).join(" ") || user.name,
    lastName: user.name.split(" ").slice(-1).join(""),
  };
};

export const createOrganizationRecord = async (organization) => {
  if (!isPostgresEnabled()) {
    return enrichOrganizationMemory(store.insert("organizations", organization));
  }

  const result = await query(
    `INSERT INTO organizations (name, description, owner_user_id)
     VALUES ($1, $2, $3)
     RETURNING id, name, description, owner_user_id, created_at`,
    [organization.name, organization.description, organization.ownerUserId],
  );

  return getOrganizationRecordById(result.rows[0].id);
};

export const listOrganizationRecords = async (searchTerm = "") => {
  if (!isPostgresEnabled()) {
    return store
      .list("organizations")
      .filter((organization) => {
        if (!searchTerm) {
          return true;
        }

        return [organization.name, organization.description].some((value) =>
          value.toLowerCase().includes(searchTerm),
        );
      })
      .map(enrichOrganizationMemory);
  }

  const result = await query(
    `SELECT
       o.id,
       o.name,
       o.description,
       o.owner_user_id,
       o.created_at,
       COUNT(DISTINCT s.id) AS follower_count,
       COUNT(DISTINCT CASE WHEN e.removed_at IS NULL THEN e.id END) AS active_event_count
     FROM organizations o
     LEFT JOIN subscriptions s ON s.organization_id = o.id
     LEFT JOIN events e ON e.organization_id = o.id
     WHERE $1 = '' OR LOWER(o.name) LIKE '%' || $1 || '%' OR LOWER(o.description) LIKE '%' || $1 || '%'
     GROUP BY o.id
     ORDER BY o.created_at DESC`,
    [searchTerm],
  );

  return mapRows(result.rows);
};

export const getOrganizationRecordById = async (organizationId) => {
  if (!isPostgresEnabled()) {
    const organization = store.get("organizations", (entry) => entry.id === organizationId);
    return organization ? enrichOrganizationMemory(organization) : null;
  }

  const result = await query(
    `SELECT
       o.id,
       o.name,
       o.description,
       o.owner_user_id,
       o.created_at,
       COUNT(DISTINCT s.id) AS follower_count,
       COUNT(DISTINCT CASE WHEN e.removed_at IS NULL THEN e.id END) AS active_event_count
     FROM organizations o
     LEFT JOIN subscriptions s ON s.organization_id = o.id
     LEFT JOIN events e ON e.organization_id = o.id
     WHERE o.id = $1
     GROUP BY o.id`,
    [organizationId],
  );

  return toCamel(result.rows[0]);
};

export const createEventRecord = async (event) => {
  if (!isPostgresEnabled()) {
    return enrichEventMemory(store.insert("events", event));
  }

  const result = await query(
    `INSERT INTO events (
       organization_id,
       created_by_user_id,
       title,
       event_date,
       location,
       description,
       image_url,
       removed_at,
       removed_reason,
       removed_by_user_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, NULL, NULL)
     RETURNING id`,
    [
      event.organizationId,
      event.createdByUserId,
      event.title,
      event.date,
      event.location,
      event.description,
      event.imageUrl,
    ],
  );

  return getEventRecordById(result.rows[0].id, true);
};

export const listEventRecords = async ({
  searchTerm = "",
  organizationId = null,
  includeRemoved = false,
} = {}) => {
  if (!isPostgresEnabled()) {
    return store
      .list("events")
      .filter((event) => {
        if (!includeRemoved && event.removedAt) {
          return false;
        }

        if (organizationId && event.organizationId !== organizationId) {
          return false;
        }

        if (!searchTerm) {
          return true;
        }

        return [event.title, event.description, event.location].some((value) =>
          value.toLowerCase().includes(searchTerm),
        );
      })
      .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
      .map(enrichEventMemory);
  }

  const result = await query(
    `SELECT
       e.id,
       e.organization_id,
       e.created_by_user_id,
       e.title,
       e.event_date AS date,
       e.location,
       e.description,
       e.image_url,
       e.removed_at,
       e.removed_reason,
       e.removed_by_user_id,
       e.created_at,
       o.name AS organization_name
     FROM events e
     JOIN organizations o ON o.id = e.organization_id
     WHERE ($1::boolean = true OR e.removed_at IS NULL)
       AND ($2::int IS NULL OR e.organization_id = $2)
       AND (
         $3 = ''
         OR LOWER(e.title) LIKE '%' || $3 || '%'
         OR LOWER(e.description) LIKE '%' || $3 || '%'
         OR LOWER(e.location) LIKE '%' || $3 || '%'
       )
     ORDER BY e.created_at DESC`,
    [includeRemoved, organizationId, searchTerm],
  );

  return mapRows(result.rows);
};

export const getEventRecordById = async (eventId, includeRemoved = false) => {
  if (!isPostgresEnabled()) {
    const event = store.get("events", (entry) => entry.id === eventId);

    if (!event || (!includeRemoved && event.removedAt)) {
      return null;
    }

    return enrichEventMemory(event);
  }

  const result = await query(
    `SELECT
       e.id,
       e.organization_id,
       e.created_by_user_id,
       e.title,
       e.event_date AS date,
       e.location,
       e.description,
       e.image_url,
       e.removed_at,
       e.removed_reason,
       e.removed_by_user_id,
       e.created_at,
       o.name AS organization_name
     FROM events e
     JOIN organizations o ON o.id = e.organization_id
     WHERE e.id = $1
       AND ($2::boolean = true OR e.removed_at IS NULL)`,
    [eventId, includeRemoved],
  );

  return toCamel(result.rows[0]);
};

export const removeEventRecord = async (eventId, removal) => {
  if (!isPostgresEnabled()) {
    const event = store.update(
      "events",
      (entry) => entry.id === eventId,
      () => removal,
    );
    return event ? enrichEventMemory(event) : null;
  }

  const result = await query(
    `UPDATE events
     SET removed_at = $2, removed_reason = $3, removed_by_user_id = $4
     WHERE id = $1
     RETURNING id`,
    [eventId, removal.removedAt, removal.removedReason, removal.removedByUserId],
  );

  if (!result.rows[0]) {
    return null;
  }

  return getEventRecordById(eventId, true);
};

export const createSubscriptionRecord = async (subscription) => {
  if (!isPostgresEnabled()) {
    return store.insert("subscriptions", subscription);
  }

  const result = await query(
    `INSERT INTO subscriptions (user_id, organization_id)
     VALUES ($1, $2)
     RETURNING id, user_id, organization_id, created_at`,
    [subscription.userId, subscription.organizationId],
  );

  return toCamel(result.rows[0]);
};

export const subscriptionExists = async (userId, organizationId) => {
  if (!isPostgresEnabled()) {
    return store.exists(
      "subscriptions",
      (subscription) =>
        subscription.userId === userId && subscription.organizationId === organizationId,
    );
  }

  const result = await query(
    `SELECT 1 FROM subscriptions WHERE user_id = $1 AND organization_id = $2 LIMIT 1`,
    [userId, organizationId],
  );

  return Boolean(result.rows[0]);
};

export const listSubscriptionsForUser = async (userId) => {
  if (!isPostgresEnabled()) {
    return store.list("subscriptions").filter((subscription) => subscription.userId === userId);
  }

  const result = await query(
    `SELECT id, user_id, organization_id, created_at
     FROM subscriptions
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );

  return mapRows(result.rows);
};

export const createNotificationsForOrganizationFollowersRecord = async (organizationId, event) => {
  if (!isPostgresEnabled()) {
    const subscriptions = store
      .list("subscriptions")
      .filter((subscription) => subscription.organizationId === organizationId);

    return subscriptions.map((subscription) =>
      store.insert("notifications", {
        userId: subscription.userId,
        organizationId,
        eventId: event.id,
        message: `New event posted: ${event.title}`,
        read: false,
      }),
    );
  }

  const result = await query(
    `INSERT INTO notifications (user_id, organization_id, event_id, message, is_read)
     SELECT user_id, organization_id, $2, $3, FALSE
     FROM subscriptions
     WHERE organization_id = $1
     RETURNING id, user_id, organization_id, event_id, message, is_read, created_at`,
    [organizationId, event.id, `New event posted: ${event.title}`],
  );

  return mapRows(result.rows);
};

export const listNotificationsForUserRecord = async (userId) => {
  if (!isPostgresEnabled()) {
    return store
      .list("notifications")
      .filter((notification) => notification.userId === userId)
      .sort((left, right) => right.id - left.id);
  }

  const result = await query(
    `SELECT id, user_id, organization_id, event_id, message, is_read, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );

  return mapRows(result.rows);
};

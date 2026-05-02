import { store } from "../models/store.js";

const enrichOrganizationMemory = (organization) => {
  const followerCount = [
    ...store
      .list("subscriptions")
      .filter((subscription) => subscription.organizationId === organization.id),
    ...store
      .list("follows")
      .filter((follow) => follow.targetType === "organization" && follow.targetId === organization.id),
  ].length;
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
  const organization = event.organizationId
    ? store.get("organizations", (entry) => entry.id === event.organizationId)
    : null;
  const creator = store.get("users", (entry) => entry.id === event.createdByUserId);

  return {
    ...event,
    organizationName: organization?.name ?? "Personal",
    authorName:
      organization?.name ??
      `${creator?.firstName ?? "Unknown"} ${creator?.lastName ?? "User"}`,
    authorType: organization ? "organization" : "user",
  };
};

export const createUserRecord = async (user) => {
  return store.insert("users", user);
};

export const findUserByEmail = async (email) => {
  return store.get("users", (user) => user.email === email);
};

export const findUserById = async (userId) => {
  return store.get("users", (user) => user.id === userId);
};

export const updateUserPasswordByEmail = async (email, passwordHash) => {
  return store.update(
    "users",
    (user) => user.email === email,
    () => ({ passwordHash }),
  );
};

export const updateUserRecord = async (userId, updates) => {
  const user = store.update(
    "users",
    (u) => u.id === userId,
    (current) => ({
      ...updates,
      name: `${updates.firstName ?? current.firstName} ${updates.lastName ?? current.lastName}`,
    }),
  );
  return user ? { ...user, name: `${user.firstName} ${user.lastName}` } : null;
};

export const hasAnyUsers = async () => {
  return store.list("users").length > 0;
};

export const listUserRecords = async () => {
  return store.list("users");
};

export const listPublicUsers = async (searchTerm = "") => {
  return store
    .list("users")
    .filter((user) => {
      if (!searchTerm) return true;
      const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim().toLowerCase();
      return [fullName, user.email ?? "", user.bio ?? ""].some((value) =>
        value.toLowerCase().includes(searchTerm),
      );
    })
    .map((user) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      name: `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim(),
      email: user.email,
      profilePictureUrl: user.profilePictureUrl ?? "",
      bannerUrl: user.bannerUrl ?? "",
      bio: user.bio ?? "",
    }));
};

export const updateUserRoleRecord = async (userId, role) => {
  return store.update("users", (u) => u.id === userId, () => ({ role }));
};

export const createOrganizationRecord = async (organization) => {
  return enrichOrganizationMemory(
    store.insert("organizations", {
      ...organization,
      bio: organization.bio ?? organization.description,
      profilePictureUrl: organization.profilePictureUrl ?? "",
      bannerUrl: organization.bannerUrl ?? "",
      adminUserIds: Array.isArray(organization.adminUserIds)
        ? organization.adminUserIds
        : [organization.ownerUserId],
    }),
  );
};

export const listOrganizationRecords = async (searchTerm = "") => {
  return store
    .list("organizations")
    .filter((organization) => {
      if (!searchTerm) {
        return true;
      }

      return [organization.name, organization.description, organization.bio ?? ""].some((value) =>
        value.toLowerCase().includes(searchTerm),
      );
    })
    .map(enrichOrganizationMemory);
};

export const getOrganizationRecordById = async (organizationId) => {
  const organization = store.get("organizations", (entry) => entry.id === organizationId);
  return organization ? enrichOrganizationMemory(organization) : null;
};

export const getOrganizationRecordByOwnerUserId = async (ownerUserId) => {
  const organization = store.get("organizations", (entry) => entry.ownerUserId === ownerUserId);
  return organization ? enrichOrganizationMemory(organization) : null;
};

export const updateOrganizationRecord = async (organizationId, updates) => {
  const updated = store.update(
    "organizations",
    (org) => org.id === organizationId,
    (current) => ({ ...current, ...updates }),
  );
  return updated ? enrichOrganizationMemory(updated) : null;
};

export const removeOrganizationRecord = async (organizationId) => {
  const org = store.get("organizations", (entry) => entry.id === organizationId);
  if (!org) return null;

  const orgEvents = store.list("events").filter((e) => e.organizationId === organizationId);
  orgEvents.forEach((e) => {
    store.removeAll("notifications", (n) => n.eventId === e.id);
  });
  store.removeAll("events", (e) => e.organizationId === organizationId);
  store.removeAll("subscriptions", (s) => s.organizationId === organizationId);
  store.removeAll("follows", (f) => f.targetType === "organization" && f.targetId === organizationId);
  store.remove("organizations", (entry) => entry.id === organizationId);
  return org;
};

export const createEventRecord = async (event) => {
  return enrichEventMemory(store.insert("events", event));
};

export const listEventRecords = async ({
  searchTerm = "",
  organizationId = null,
  includeRemoved = false,
} = {}) => {
  return store
    .list("events")
    .filter((event) => {
      if (!includeRemoved && event.removedAt) {
        return false;
      }

      if (organizationId !== null && event.organizationId !== organizationId) {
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
};

export const getEventRecordById = async (eventId, includeRemoved = false) => {
  const event = store.get("events", (entry) => entry.id === eventId);

  if (!event || (!includeRemoved && event.removedAt)) {
    return null;
  }

  return enrichEventMemory(event);
};

export const removeEventRecord = async (eventId, removal) => {
  const event = store.update(
    "events",
    (entry) => entry.id === eventId,
    () => removal,
  );
  return event ? enrichEventMemory(event) : null;
};

export const createSubscriptionRecord = async (subscription) => {
  if (subscription.targetType && subscription.targetId) {
    return store.insert("follows", subscription);
  }
  return store.insert("subscriptions", {
    ...subscription,
    targetType: "organization",
    targetId: subscription.organizationId,
  });
};

export const subscriptionExists = async (userId, targetTypeOrOrganizationId, targetIdMaybe) => {
  const targetType = typeof targetTypeOrOrganizationId === "string" ? targetTypeOrOrganizationId : "organization";
  const targetId = typeof targetTypeOrOrganizationId === "number"
    ? targetTypeOrOrganizationId
    : targetIdMaybe;

  return (
    store.exists(
      "subscriptions",
      (subscription) =>
        subscription.userId === userId &&
        ((subscription.organizationId && targetType === "organization" && subscription.organizationId === targetId) ||
          (subscription.targetType === targetType && subscription.targetId === targetId)),
    ) ||
    store.exists(
      "follows",
      (follow) =>
        follow.userId === userId && follow.targetType === targetType && follow.targetId === targetId,
    )
  );
};

export const listSubscriptionsForUser = async (userId) => {
  return [
    ...store.list("subscriptions").filter((subscription) => subscription.userId === userId),
    ...store.list("follows").filter((follow) => follow.userId === userId),
  ];
};

export const createNotificationsForOrganizationFollowersRecord = async (organizationId, event) => {
  const orgFollowers = [
    ...store
      .list("subscriptions")
      .filter((subscription) => subscription.organizationId === organizationId),
    ...store
      .list("follows")
      .filter((follow) => follow.targetType === "organization" && follow.targetId === organizationId),
  ];

  const userFollowers = store
    .list("follows")
    .filter((follow) => follow.targetType === "user" && follow.targetId === event.createdByUserId);

  const recipients = new Set([
    ...orgFollowers.map((item) => item.userId),
    ...userFollowers.map((item) => item.userId),
  ]);

  recipients.delete(event.createdByUserId);

  return [...recipients].map((userId) =>
    store.insert("notifications", {
      userId,
      organizationId: organizationId ?? null,
      eventId: event.id,
      message: `New post: ${event.title}`,
      read: false,
    }),
  );
};

export const listNotificationsForUserRecord = async (userId) => {
  return store
    .list("notifications")
    .filter((notification) => notification.userId === userId)
    .sort((left, right) => right.id - left.id);
};

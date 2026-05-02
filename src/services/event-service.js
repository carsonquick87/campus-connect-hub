import {
  createEventRecord,
  getOrganizationRecordById,
  getEventRecordById,
  listEventRecords,
  removeEventRecord,
} from "../data/repository.js";
import { createNotificationsForOrganizationFollowers } from "./notification-service.js";
import {
  ValidationError,
  requirePositiveInteger,
  requireString,
} from "../utils/validation.js";

export const createEvent = async (
  { title, date, location, description, organizationId, imageUrl },
  currentUser,
) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  let resolvedOrganizationId = null;
  let organization = null;

  if (organizationId !== undefined && organizationId !== null && organizationId !== "") {
    resolvedOrganizationId = requirePositiveInteger(organizationId, "organizationId");
    organization = await getOrganizationRecordById(resolvedOrganizationId);

    if (!organization) {
      throw new ValidationError("organizationId does not match an existing organization.");
    }

    const orgAdminIds = Array.isArray(organization.adminUserIds)
      ? organization.adminUserIds
      : [organization.ownerUserId];
    if (!orgAdminIds.includes(currentUser.id)) {
      throw new ValidationError("Only organization admins can post for this organization.");
    }
  }

  if (typeof imageUrl === "string" && imageUrl && !imageUrl.startsWith("data:image/")) {
    throw new ValidationError("Post image must be uploaded as an image file.");
  }

  const resolvedDate = date ? new Date(date) : null;
  if (resolvedDate && Number.isNaN(resolvedDate.getTime())) {
    throw new ValidationError("date must be a valid date.");
  }

  const event = await createEventRecord({
    title: requireString(title, "title", { min: 3, max: 120 }),
    date: resolvedDate ? resolvedDate.toISOString() : null,
    location: location ? requireString(location, "location", { min: 2, max: 120 }) : "",
    description: requireString(description, "description", { min: 10, max: 500 }),
    imageUrl: typeof imageUrl === "string" ? imageUrl.trim() : "",
    organizationId: resolvedOrganizationId,
    createdByUserId: currentUser.id,
  });

  await createNotificationsForOrganizationFollowers(resolvedOrganizationId, event);
  return event;
};

export const listEvents = async (query = {}, currentUser = null) => {
  const searchTerm = query.q?.trim().toLowerCase() ?? "";
  const organizationId =
    query.organizationId === undefined ? null : Number.parseInt(query.organizationId, 10);
  const includeRemoved = query.includeRemoved === "true";

  return listEventRecords({ searchTerm, organizationId, includeRemoved });
};

export const getEventById = async (eventId) => {
  const resolvedEventId = requirePositiveInteger(eventId, "eventId");
  return getEventRecordById(resolvedEventId);
};

export const removeEvent = async (eventId, { reason } = {}, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const resolvedEventId = requirePositiveInteger(eventId, "eventId");
  const existingEvent = await getEventRecordById(resolvedEventId, true);

  if (!existingEvent) {
    throw new ValidationError("eventId does not match an existing event.");
  }

  const isCreator = existingEvent.createdByUserId === currentUser.id;
  let isOrgAdmin = false;

  if (existingEvent.organizationId) {
    const organization = await getOrganizationRecordById(existingEvent.organizationId);
    const orgAdminIds = Array.isArray(organization?.adminUserIds)
      ? organization.adminUserIds
      : [organization?.ownerUserId].filter(Boolean);
    isOrgAdmin = orgAdminIds.includes(currentUser.id);
  }

  if (!isCreator && !isOrgAdmin) {
    throw new ValidationError("Only the post creator or organization admins can remove this post.");
  }

  const removalReason = typeof reason === "string" && reason.trim()
    ? reason.trim().slice(0, 200)
    : "Removed by owner/admin";

  const event = await removeEventRecord(resolvedEventId, {
    removedAt: new Date().toISOString(),
    removedReason: removalReason,
    removedByUserId: currentUser.id,
  });

  return event;
};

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
  requireDate,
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

  const resolvedOrganizationId = requirePositiveInteger(organizationId, "organizationId");
  const organization = await getOrganizationRecordById(resolvedOrganizationId);

  if (!organization) {
    throw new ValidationError("organizationId does not match an existing organization.");
  }

  if (organization.ownerUserId !== currentUser.id) {
    throw new ValidationError("Only the organization owner can create events.");
  }

  const event = await createEventRecord({
    title: requireString(title, "title", { min: 3, max: 120 }),
    date: requireDate(date, "date"),
    location: requireString(location, "location", { min: 2, max: 120 }),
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
  const includeRemoved = currentUser?.role === "admin" && query.includeRemoved === "true";

  return listEventRecords({ searchTerm, organizationId, includeRemoved });
};

export const getEventById = async (eventId) => {
  const resolvedEventId = requirePositiveInteger(eventId, "eventId");
  return getEventRecordById(resolvedEventId);
};

export const removeEvent = async (eventId, { reason }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  if (currentUser.role !== "admin") {
    throw new ValidationError("Only admins can remove inappropriate content.");
  }

  const resolvedEventId = requirePositiveInteger(eventId, "eventId");
  const removalReason = requireString(reason, "reason", { min: 5, max: 200 });
  const event = await removeEventRecord(resolvedEventId, {
    removedAt: new Date().toISOString(),
    removedReason: removalReason,
    removedByUserId: currentUser.id,
  });

  if (!event) {
    throw new ValidationError("eventId does not match an existing event.");
  }

  return event;
};

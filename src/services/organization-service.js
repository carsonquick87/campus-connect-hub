import {
  createOrganizationRecord,
  findUserById,
  getOrganizationRecordById,
  listOrganizationRecords,
  removeOrganizationRecord,
  updateOrganizationRecord,
} from "../data/repository.js";
import { ValidationError, requireString } from "../utils/validation.js";

const assertOrganizationAdmin = (organization, currentUser) => {
  const adminIds = Array.isArray(organization.adminUserIds)
    ? organization.adminUserIds
    : [organization.ownerUserId];
  if (!adminIds.includes(currentUser.id)) {
    throw new ValidationError("Only organization admins can do this action.");
  }
};

export const createOrganization = async ({ name, description }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  return createOrganizationRecord({
    name: requireString(name, "name", { min: 2, max: 120 }),
    description: requireString(description, "description", { min: 10, max: 500 }),
    bio: requireString(description, "description", { min: 10, max: 500 }),
    profilePictureUrl: "",
    bannerUrl: "",
    ownerUserId: currentUser.id,
    adminUserIds: [currentUser.id],
  });
};

export const listOrganizations = async (query = {}) => {
  const searchTerm = query.q?.trim().toLowerCase() ?? "";
  return listOrganizationRecords(searchTerm);
};

export const getOrganizationById = async (organizationId) => getOrganizationRecordById(organizationId);

export const deleteOrganization = async (organizationId, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const organization = await getOrganizationRecordById(organizationId);

  if (!organization) {
    throw new ValidationError("Organization not found.");
  }

  assertOrganizationAdmin(organization, currentUser);

  return removeOrganizationRecord(organizationId);
};

export const updateOrganizationProfile = async (organizationId, body, currentUser) => {
  if (!currentUser) throw new ValidationError("Authentication required.");

  const organization = await getOrganizationRecordById(organizationId);
  if (!organization) throw new ValidationError("Organization not found.");

  assertOrganizationAdmin(organization, currentUser);

  const updates = {};
  if (body.name !== undefined) {
    updates.name = requireString(body.name, "name", { min: 2, max: 120 });
  }
  if (body.description !== undefined) {
    updates.description = requireString(body.description, "description", { min: 10, max: 500 });
  }
  if (body.bio !== undefined) {
    updates.bio = requireString(body.bio || "", "bio", { min: 0, max: 240 });
  }
  if (body.profilePictureUrl !== undefined) {
    if (body.profilePictureUrl && !String(body.profilePictureUrl).startsWith("data:image/")) {
      throw new ValidationError("Organization profile image must be uploaded from a file.");
    }
    updates.profilePictureUrl = String(body.profilePictureUrl || "").trim();
  }
  if (body.bannerUrl !== undefined) {
    if (body.bannerUrl && !String(body.bannerUrl).startsWith("data:image/")) {
      throw new ValidationError("Organization banner must be uploaded from a file.");
    }
    updates.bannerUrl = String(body.bannerUrl || "").trim();
  }

  return updateOrganizationRecord(organizationId, updates);
};

export const addOrganizationAdmin = async (organizationId, targetUserId, currentUser) => {
  if (!currentUser) throw new ValidationError("Authentication required.");

  const organization = await getOrganizationRecordById(organizationId);
  if (!organization) throw new ValidationError("Organization not found.");
  assertOrganizationAdmin(organization, currentUser);

  const targetUser = await findUserById(targetUserId);
  if (!targetUser) throw new ValidationError("User not found.");

  const adminIds = Array.isArray(organization.adminUserIds)
    ? organization.adminUserIds
    : [organization.ownerUserId];

  if (adminIds.includes(targetUserId)) {
    throw new ValidationError("User is already an admin.");
  }

  return updateOrganizationRecord(organizationId, { adminUserIds: [...adminIds, targetUserId] });
};

export const removeOrganizationAdmin = async (organizationId, targetUserId, currentUser) => {
  if (!currentUser) throw new ValidationError("Authentication required.");

  const organization = await getOrganizationRecordById(organizationId);
  if (!organization) throw new ValidationError("Organization not found.");

  if (organization.ownerUserId !== currentUser.id) {
    throw new ValidationError("Only the organization owner can remove admins.");
  }

  if (targetUserId === organization.ownerUserId) {
    throw new ValidationError("Cannot remove the organization owner from admins.");
  }

  const adminIds = Array.isArray(organization.adminUserIds)
    ? organization.adminUserIds
    : [organization.ownerUserId];

  return updateOrganizationRecord(organizationId, {
    adminUserIds: adminIds.filter((id) => id !== targetUserId),
  });
};

import {
  createOrganizationRecord,
  getOrganizationRecordById,
  listOrganizationRecords,
} from "../data/repository.js";
import { ValidationError, requireString } from "../utils/validation.js";

export const createOrganization = async ({ name, description }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  if (currentUser.role !== "org_admin") {
    throw new ValidationError("Only organization admins can create organizations.");
  }

  return createOrganizationRecord({
    name: requireString(name, "name", { min: 2, max: 120 }),
    description: requireString(description, "description", { min: 10, max: 500 }),
    ownerUserId: currentUser.id,
  });
};

export const listOrganizations = async (query = {}) => {
  const searchTerm = query.q?.trim().toLowerCase() ?? "";
  return listOrganizationRecords(searchTerm);
};

export const getOrganizationById = async (organizationId) => getOrganizationRecordById(organizationId);

import {
  createOrganization,
  getOrganizationById,
  listOrganizations,
} from "../services/organization-service.js";

export const getOrganizations = async (query) => listOrganizations(query);

export const getOrganization = async (organizationId) => getOrganizationById(organizationId);

export const postOrganization = async (body, currentUser) => createOrganization(body, currentUser);

import {
  addOrganizationAdmin,
  createOrganization,
  deleteOrganization,
  getOrganizationById,
  listOrganizations,
  removeOrganizationAdmin,
  updateOrganizationProfile,
} from "../services/organization-service.js";

export const getOrganizations = async (query) => listOrganizations(query);

export const getOrganization = async (organizationId) => getOrganizationById(organizationId);

export const postOrganization = async (body, currentUser) => createOrganization(body, currentUser);

export const putOrganization = async (organizationId, body, currentUser) =>
  updateOrganizationProfile(organizationId, body, currentUser);

export const deleteOrganizationById = async (organizationId, currentUser) =>
  deleteOrganization(organizationId, currentUser);

export const postOrganizationAdmin = async (organizationId, body, currentUser) =>
  addOrganizationAdmin(organizationId, body.userId, currentUser);

export const deleteOrganizationAdmin = async (organizationId, targetUserId, currentUser) =>
  removeOrganizationAdmin(organizationId, targetUserId, currentUser);

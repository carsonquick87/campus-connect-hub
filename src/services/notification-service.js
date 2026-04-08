import {
  createNotificationsForOrganizationFollowersRecord,
  listNotificationsForUserRecord,
} from "../data/repository.js";

export const createNotificationsForOrganizationFollowers = (organizationId, event) => {
  return createNotificationsForOrganizationFollowersRecord(organizationId, event);
};

export const getNotificationsForUser = async (userId) => listNotificationsForUserRecord(userId);

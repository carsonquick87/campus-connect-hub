import {
  createSubscriptionRecord,
  getOrganizationRecordById,
  listSubscriptionsForUser,
  subscriptionExists,
} from "../data/repository.js";
import { ValidationError, requirePositiveInteger } from "../utils/validation.js";

export const subscribeToOrganization = async ({ organizationId }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const resolvedOrganizationId = requirePositiveInteger(organizationId, "organizationId");
  const organization = await getOrganizationRecordById(resolvedOrganizationId);

  if (!organization) {
    throw new ValidationError("organizationId does not match an existing organization.");
  }

  const alreadySubscribed = await subscriptionExists(currentUser.id, resolvedOrganizationId);

  if (alreadySubscribed) {
    throw new ValidationError("User is already subscribed to this organization.");
  }

  return createSubscriptionRecord({
    userId: currentUser.id,
    organizationId: resolvedOrganizationId,
  });
};

export const getUserSubscriptions = async (currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  return listSubscriptionsForUser(currentUser.id);
};

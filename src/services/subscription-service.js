import {
  createSubscriptionRecord,
  findUserById,
  getOrganizationRecordById,
  listSubscriptionsForUser,
  subscriptionExists,
} from "../data/repository.js";
import { ValidationError, requirePositiveInteger } from "../utils/validation.js";

export const subscribeToOrganization = async ({ organizationId, targetType, targetId }, currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  const resolvedTargetType = targetType ?? "organization";
  const resolvedTargetId = requirePositiveInteger(
    targetId ?? organizationId,
    targetType ? "targetId" : "organizationId",
  );

  if (!["organization", "user"].includes(resolvedTargetType)) {
    throw new ValidationError("targetType must be organization or user.");
  }

  if (resolvedTargetType === "organization") {
    const organization = await getOrganizationRecordById(resolvedTargetId);
    if (!organization) {
      throw new ValidationError("organizationId does not match an existing organization.");
    }
  } else {
    const user = await findUserById(resolvedTargetId);
    if (!user) {
      throw new ValidationError("target user was not found.");
    }
    if (user.id === currentUser.id) {
      throw new ValidationError("You cannot follow your own account.");
    }
  }

  const alreadySubscribed = await subscriptionExists(
    currentUser.id,
    resolvedTargetType,
    resolvedTargetId,
  );

  if (alreadySubscribed) {
    throw new ValidationError("You are already following this account.");
  }

  return createSubscriptionRecord({
    userId: currentUser.id,
    targetType: resolvedTargetType,
    targetId: resolvedTargetId,
    organizationId: resolvedTargetType === "organization" ? resolvedTargetId : null,
  });
};

export const getUserSubscriptions = async (currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  return listSubscriptionsForUser(currentUser.id);
};

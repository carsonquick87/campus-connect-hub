import { getNotificationsForUser } from "../services/notification-service.js";
import { ValidationError } from "../utils/validation.js";

export const getNotifications = async (currentUser) => {
  if (!currentUser) {
    throw new ValidationError("Authentication required.");
  }

  return getNotificationsForUser(currentUser.id);
};

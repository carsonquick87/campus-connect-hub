import { getUserSubscriptions, subscribeToOrganization } from "../services/subscription-service.js";

export const postSubscription = async (body, currentUser) => subscribeToOrganization(body, currentUser);

export const getSubscriptions = async (currentUser) => getUserSubscriptions(currentUser);

import {
  createEvent,
  getEventById,
  listEvents,
  removeEvent,
} from "../services/event-service.js";

export const getEvents = async (query, currentUser) => listEvents(query, currentUser);

export const getEvent = async (eventId) => getEventById(eventId);

export const postEvent = async (body, currentUser) => createEvent(body, currentUser);

export const deleteEvent = async (eventId, body, currentUser) =>
  removeEvent(eventId, body, currentUser);

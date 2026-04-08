import assert from "node:assert/strict";
import test from "node:test";
import { Readable } from "node:stream";

import { store } from "../src/models/store.js";
import { routeRequest } from "../src/routes/index.js";

const request = async ({ method, path, headers = {}, body }) => {
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  req.method = method;
  req.url = path;
  req.headers = {
    host: "localhost",
    ...headers,
  };

  let statusCode = 200;
  let payload = "";
  const res = {
    writeHead(code) {
      statusCode = code;
    },
    end(chunk = "") {
      payload = chunk;
    },
  };

  await routeRequest(req, res);
  return {
    status: statusCode,
    json: () => JSON.parse(payload),
  };
};

test("register, subscribe, create event, and fetch notifications", async () => {
  store.reset();
  const adminRegistration = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Org",
      lastName: "Admin",
      email: "admin@iu.edu",
      password: "StrongPass123",
      role: "org_admin",
    },
  });
  assert.equal(adminRegistration.status, 201);
  const adminData = await adminRegistration.json();

  const studentRegistration = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Student",
      lastName: "User",
      email: "student@iu.edu",
      password: "StrongPass123",
      role: "student",
    },
  });
  assert.equal(studentRegistration.status, 201);
  const studentData = await studentRegistration.json();

  const organizationResponse = await request({
    method: "POST",
    path: "/organizations",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${adminData.token}`,
    },
    body: {
      name: "Coding Club",
      description: "Student-led organization for hackathons and workshops.",
    },
  });
  assert.equal(organizationResponse.status, 201);
  const organization = await organizationResponse.json();

  const subscriptionResponse = await request({
    method: "POST",
    path: "/subscribe",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${studentData.token}`,
    },
    body: { organizationId: organization.id },
  });
  assert.equal(subscriptionResponse.status, 201);

  const eventResponse = await request({
    method: "POST",
    path: "/events",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${adminData.token}`,
    },
    body: {
      title: "Hackathon",
      date: "2026-04-10T14:00:00.000Z",
      location: "Campus Hall",
      description: "24-hour coding event with mentors and prizes.",
      organizationId: organization.id,
    },
  });
  assert.equal(eventResponse.status, 201);

  const notificationsResponse = await request({
    method: "GET",
    path: "/notifications",
    headers: {
      authorization: `Bearer ${studentData.token}`,
    },
  });
  assert.equal(notificationsResponse.status, 200);
  const notifications = await notificationsResponse.json();
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].message, "New event posted: Hackathon");
});

test("rejects event creation from non-owner", async () => {
  store.reset();

  const ownerResponse = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Event",
      lastName: "Owner",
      email: "owner@iu.edu",
      password: "StrongPass123",
      role: "org_admin",
    },
  });
  const owner = await ownerResponse.json();

  const intruderResponse = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Other",
      lastName: "Admin",
      email: "intruder@iu.edu",
      password: "StrongPass123",
      role: "org_admin",
    },
  });
  const intruder = await intruderResponse.json();

  const organizationResponse = await request({
    method: "POST",
    path: "/organizations",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${owner.token}`,
    },
    body: {
      name: "Robotics Club",
      description: "Robotics organization for campus projects and demos.",
    },
  });
  const organization = await organizationResponse.json();

  const eventResponse = await request({
    method: "POST",
    path: "/events",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${intruder.token}`,
    },
    body: {
      title: "Unauthorized Event",
      date: "2026-05-10T14:00:00.000Z",
      location: "Lab 3",
      description: "This should fail because the user does not own the org.",
      organizationId: organization.id,
    },
  });

  assert.equal(eventResponse.status, 400);
  const payload = await eventResponse.json();
  assert.match(payload.message, /Only the organization owner/);
});

test("supports event search and admin moderation", async () => {
  store.reset();

  const adminResponse = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Platform",
      lastName: "Admin",
      email: "platform-admin@iu.edu",
      password: "StrongPass123",
      role: "admin",
    },
  });
  const platformAdmin = await adminResponse.json();

  const orgAdminResponse = await request({
    method: "POST",
    path: "/register",
    headers: { "Content-Type": "application/json" },
    body: {
      firstName: "Club",
      lastName: "Admin",
      email: "club-admin@iu.edu",
      password: "StrongPass123",
      role: "org_admin",
    },
  });
  const orgAdmin = await orgAdminResponse.json();

  const organizationResponse = await request({
    method: "POST",
    path: "/organizations",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${orgAdmin.token}`,
    },
    body: {
      name: "Art Society",
      description: "Campus art club and gallery events.",
    },
  });
  const organization = await organizationResponse.json();

  const eventResponse = await request({
    method: "POST",
    path: "/events",
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${orgAdmin.token}`,
    },
    body: {
      title: "Spring Art Showcase",
      date: "2026-04-20T18:00:00.000Z",
      location: "Student Center",
      description: "Student artwork and live performances.",
      organizationId: organization.id,
      imageUrl: "https://example.com/showcase.jpg",
    },
  });
  const event = await eventResponse.json();

  const searchResponse = await request({
    method: "GET",
    path: "/events?q=showcase",
  });
  const searchResults = await searchResponse.json();
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].title, "Spring Art Showcase");

  const moderationResponse = await request({
    method: "DELETE",
    path: `/events/${event.id}`,
    headers: {
      "Content-Type": "application/json",
      authorization: `Bearer ${platformAdmin.token}`,
    },
    body: {
      reason: "Test moderation for inappropriate content.",
    },
  });
  assert.equal(moderationResponse.status, 200);

  const afterRemovalResponse = await request({
    method: "GET",
    path: "/events?q=showcase",
  });
  const afterRemoval = await afterRemovalResponse.json();
  assert.equal(afterRemoval.length, 0);
});

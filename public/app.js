const state = {
  token: localStorage.getItem("asma-token") ?? "",
  user: JSON.parse(localStorage.getItem("asma-user") ?? "null"),
  organizations: [],
  events: [],
  subscriptions: [],
  notifications: [],
  searchTerm: "",
};

const elements = {
  entryScreen: document.querySelector("#entryScreen"),
  authPanel: document.querySelector("#authPanel"),
  appView: document.querySelector("#appView"),
  entryCreateAccount: document.querySelector("#entryCreateAccount"),
  entryLogin: document.querySelector("#entryLogin"),
  entryOpenFeed: document.querySelector("#entryOpenFeed"),
  backToEntryFromAuth: document.querySelector("#backToEntryFromAuth"),
  profileAvatar: document.querySelector("#profileAvatar"),
  sessionName: document.querySelector("#sessionName"),
  sessionRole: document.querySelector("#sessionRole"),
  searchInput: document.querySelector("#searchInput"),
  refreshAllButton: document.querySelector("#refreshAllButton"),
  organizationStories: document.querySelector("#organizationStories"),
  feedList: document.querySelector("#feedList"),
  subscriptionList: document.querySelector("#subscriptionList"),
  notificationList: document.querySelector("#notificationList"),
  moderationCard: document.querySelector("#moderationCard"),
  moderationList: document.querySelector("#moderationList"),
  consoleOutput: document.querySelector("#consoleOutput"),
  registerForm: document.querySelector("#registerForm"),
  loginForm: document.querySelector("#loginForm"),
  organizationForm: document.querySelector("#organizationForm"),
  eventForm: document.querySelector("#eventForm"),
  eventOrganizationSelect: document.querySelector("#eventOrganizationSelect"),
  logoutButton: document.querySelector("#logoutButton"),
  refreshSubscriptionsButton: document.querySelector("#refreshSubscriptionsButton"),
  refreshNotificationsButton: document.querySelector("#refreshNotificationsButton"),
  refreshModerationButton: document.querySelector("#refreshModerationButton"),
  clearConsoleButton: document.querySelector("#clearConsoleButton"),
  orgComposerCard: document.querySelector("#orgComposerCard"),
  eventComposerCard: document.querySelector("#eventComposerCard"),
};

const writeConsole = (label, payload) => {
  elements.consoleOutput.textContent = `${label}\n\n${JSON.stringify(payload, null, 2)}`;
};

const flashMessage = (message) => {
  window.alert(message);
};

const showSection = (section) => {
  elements.entryScreen.classList.toggle("hidden", section !== "entry");
  elements.authPanel.classList.toggle("hidden", section !== "auth");
  elements.appView.classList.toggle("hidden", section !== "app");
};

const initialsFromName = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "IU";

const formatDate = (value) =>
  new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

const saveSession = (payload) => {
  state.token = payload.token;
  state.user = payload.user;
  localStorage.setItem("asma-token", state.token);
  localStorage.setItem("asma-user", JSON.stringify(state.user));
  renderSession();
  showSection("app");
};

const clearSession = () => {
  state.token = "";
  state.user = null;
  localStorage.removeItem("asma-token");
  localStorage.removeItem("asma-user");
  renderSession();
};

const isOrgAdmin = () => state.user?.role === "org_admin";
const isAdmin = () => state.user?.role === "admin";
const isStudent = () => state.user?.role === "student";

const api = async (path, { method = "GET", body } = {}) => {
  const response = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();
  writeConsole(`${method} ${path} -> ${response.status}`, payload);

  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed.");
  }

  return payload;
};

const getSubscribedOrgIds = () => new Set(state.subscriptions.map((item) => item.organizationId));

const renderSession = () => {
  const displayName = state.user
    ? `${state.user.firstName ?? ""} ${state.user.lastName ?? ""}`.trim() || state.user.name
    : "Guest";
  const roleLabel = state.user
    ? state.user.role === "org_admin"
      ? "Organization Admin"
      : state.user.role === "admin"
        ? "Platform Admin"
        : "Student"
    : "Log in to post and subscribe";

  elements.sessionName.textContent = displayName;
  elements.sessionRole.textContent = roleLabel;
  elements.profileAvatar.textContent = initialsFromName(displayName);
  elements.orgComposerCard.classList.toggle("hidden", !isOrgAdmin());
  elements.eventComposerCard.classList.toggle("hidden", !isOrgAdmin());
  elements.moderationCard.classList.toggle("hidden", !isAdmin());
};

const renderOrganizationSelect = () => {
  const ownOrganizations = state.organizations.filter(
    (organization) => organization.ownerUserId === state.user?.id,
  );

  elements.eventOrganizationSelect.innerHTML = [
    '<option value="">Select organization</option>',
    ...ownOrganizations.map(
      (organization) =>
        `<option value="${organization.id}">${organization.name} (#${organization.id})</option>`,
    ),
  ].join("");
};

const renderOrganizations = () => {
  if (!state.organizations.length) {
    elements.organizationStories.innerHTML =
      '<div class="empty-state"><p>No organizations yet.</p></div>';
    return;
  }

  const subscribedOrgIds = getSubscribedOrgIds();

  elements.organizationStories.innerHTML = state.organizations
    .map((organization) => {
      const subscribed = subscribedOrgIds.has(organization.id);
      const subscribeButton = isStudent()
        ? `<button class="inline-action subscribe-button" data-org-id="${organization.id}" ${
            subscribed ? "disabled" : ""
          }>${subscribed ? "Following" : "Follow"}</button>`
        : "";

      return `
        <article class="story-pill">
          <div class="story-avatar">${initialsFromName(organization.name)}</div>
          <div class="story-name">${organization.name}</div>
          <div class="story-meta">${organization.followerCount} followers</div>
          ${subscribeButton}
        </article>
      `;
    })
    .join("");
};

const renderFeed = () => {
  if (!state.events.length) {
    elements.feedList.innerHTML = `
      <div class="empty-state">
        <h3>No events found</h3>
        <p>Try a different search, or post the first campus event.</p>
      </div>
    `;
    return;
  }

  const subscribedOrgIds = getSubscribedOrgIds();

  elements.feedList.innerHTML = state.events
    .map((event) => {
      const subscribeButton = isStudent()
        ? `<button class="inline-action subscribe-button" data-org-id="${event.organizationId}" ${
            subscribedOrgIds.has(event.organizationId) ? "disabled" : ""
          }>${
            subscribedOrgIds.has(event.organizationId) ? "Following organization" : "Follow organization"
          }</button>`
        : "";
      const moderationButton = isAdmin()
        ? `<button class="inline-action moderate-button" data-event-id="${event.id}">Remove post</button>`
        : "";
      const image = event.imageUrl
        ? `<img class="feed-image" src="${event.imageUrl}" alt="${event.title}" />`
        : '<div class="feed-image"></div>';

      return `
        <article class="feed-card">
          <div class="feed-card-top">
            <div class="feed-author">
              <div class="feed-author-badge">${initialsFromName(event.organizationName)}</div>
              <div>
                <p><strong>${event.organizationName}</strong></p>
                <small>${formatDate(event.createdAt)}</small>
              </div>
            </div>
            <div class="feed-meta">
              <small>#${event.id}</small>
            </div>
          </div>
          ${image}
          <div class="feed-caption">
            <div>
              <h3>${event.title}</h3>
              <p class="feed-caption-meta">${formatDate(event.date)} at ${event.location}</p>
            </div>
            <p>${event.description}</p>
            <div class="feed-actions">
              <span class="status-chip">${event.organizationName}</span>
              ${subscribeButton}
              ${moderationButton}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
};

const renderSubscriptions = () => {
  if (!state.user) {
    elements.subscriptionList.innerHTML =
      '<div class="empty-state"><p>Log in to see your subscriptions.</p></div>';
    return;
  }

  if (!state.subscriptions.length) {
    elements.subscriptionList.innerHTML =
      '<div class="empty-state"><p>No subscriptions yet.</p></div>';
    return;
  }

  elements.subscriptionList.innerHTML = state.subscriptions
    .map((subscription) => {
      const organization = state.organizations.find((item) => item.id === subscription.organizationId);
      return `
        <div class="compact-item">
          <h4>${organization?.name ?? `Organization #${subscription.organizationId}`}</h4>
          <p>Following for updates and event notifications.</p>
        </div>
      `;
    })
    .join("");
};

const renderNotifications = () => {
  if (!state.user) {
    elements.notificationList.innerHTML =
      '<div class="empty-state"><p>Log in to view notifications.</p></div>';
    return;
  }

  if (!state.notifications.length) {
    elements.notificationList.innerHTML =
      '<div class="empty-state"><p>No notifications yet.</p></div>';
    return;
  }

  elements.notificationList.innerHTML = state.notifications
    .map(
      (notification) => `
        <div class="compact-item">
          <h4>${notification.message}</h4>
          <p>Event #${notification.eventId}</p>
        </div>
      `,
    )
    .join("");
};

const renderModeration = async () => {
  if (!isAdmin()) {
    elements.moderationList.innerHTML = "";
    return;
  }

  const events = await api("/events?includeRemoved=true");
  elements.moderationList.innerHTML = events
    .map((event) => {
      const status = event.removedAt ? "Removed" : "Active";
      const action = event.removedAt
        ? ""
        : `<button class="inline-action moderate-button" data-event-id="${event.id}">Remove</button>`;

      return `
        <div class="compact-item">
          <h4>${event.title}</h4>
          <p>${event.organizationName}</p>
          <p class="muted-copy">${status}</p>
          ${action}
        </div>
      `;
    })
    .join("");
};

const loadOrganizations = async () => {
  const query = state.searchTerm ? `?q=${encodeURIComponent(state.searchTerm)}` : "";
  state.organizations = await api(`/organizations${query}`);
  renderOrganizations();
  renderOrganizationSelect();
  renderSubscriptions();
};

const loadFeed = async () => {
  const query = state.searchTerm ? `?q=${encodeURIComponent(state.searchTerm)}` : "";
  state.events = await api(`/events${query}`);
  renderFeed();
};

const loadSubscriptions = async () => {
  if (!state.user) {
    state.subscriptions = [];
    renderSubscriptions();
    return;
  }

  state.subscriptions = await api("/subscriptions");
  renderSubscriptions();
  renderOrganizations();
  renderFeed();
};

const loadNotifications = async () => {
  if (!state.user) {
    state.notifications = [];
    renderNotifications();
    return;
  }

  state.notifications = await api("/notifications");
  renderNotifications();
};

const refreshEverything = async () => {
  await Promise.all([loadOrganizations(), loadFeed()]);

  if (state.user) {
    await Promise.all([loadSubscriptions(), loadNotifications()]);
  } else {
    renderSubscriptions();
    renderNotifications();
  }

  if (isAdmin()) {
    await renderModeration();
  } else {
    elements.moderationList.innerHTML = "";
  }
};

const handleSubscribe = async (organizationId) => {
  await api("/subscribe", {
    method: "POST",
    body: { organizationId },
  });
  await Promise.all([loadSubscriptions(), loadNotifications()]);
};

const handleModerate = async (eventId) => {
  const reason = window.prompt("Why are you removing this post?", "Inappropriate content");

  if (!reason) {
    return;
  }

  await api(`/events/${eventId}`, {
    method: "DELETE",
    body: { reason },
  });

  await Promise.all([loadFeed(), renderModeration()]);
};

elements.registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.registerForm).entries());

  try {
    const payload = await api("/register", { method: "POST", body: values });
    saveSession(payload);
    elements.registerForm.reset();
    await refreshEverything();
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.loginForm).entries());

  try {
    const payload = await api("/login", { method: "POST", body: values });
    saveSession(payload);
    elements.loginForm.reset();
    await refreshEverything();
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.organizationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.organizationForm).entries());

  try {
    await api("/organizations", { method: "POST", body: values });
    elements.organizationForm.reset();
    await loadOrganizations();
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.eventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.eventForm).entries());

  try {
    await api("/events", {
      method: "POST",
      body: {
        ...values,
        organizationId: Number(values.organizationId),
        date: new Date(values.date).toISOString(),
      },
    });
    elements.eventForm.reset();
    await Promise.all([loadFeed(), loadNotifications()]);
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.logoutButton.addEventListener("click", async () => {
  clearSession();
  state.subscriptions = [];
  state.notifications = [];
  renderSubscriptions();
  renderNotifications();
  showSection("entry");
  await refreshEverything();
});

elements.entryCreateAccount.addEventListener("click", () => {
  showSection("auth");
  elements.registerForm.querySelector('input[name="firstName"]').focus();
});

elements.entryLogin.addEventListener("click", () => {
  showSection("auth");
  elements.loginForm.querySelector('input[name="email"]').focus();
});

elements.entryOpenFeed.addEventListener("click", async () => {
  showSection("app");
  await refreshEverything();
});

elements.backToEntryFromAuth.addEventListener("click", () => {
  showSection("entry");
});

elements.refreshAllButton.addEventListener("click", () => {
  refreshEverything().catch((error) => flashMessage(error.message));
});

elements.refreshSubscriptionsButton.addEventListener("click", () => {
  loadSubscriptions().catch((error) => flashMessage(error.message));
});

elements.refreshNotificationsButton.addEventListener("click", () => {
  loadNotifications().catch((error) => flashMessage(error.message));
});

elements.refreshModerationButton.addEventListener("click", () => {
  renderModeration().catch((error) => flashMessage(error.message));
});

elements.clearConsoleButton.addEventListener("click", () => {
  elements.consoleOutput.textContent = "Console cleared.";
});

elements.searchInput.addEventListener("input", async (event) => {
  state.searchTerm = event.target.value.trim();
  try {
    await Promise.all([loadOrganizations(), loadFeed()]);
  } catch (error) {
    flashMessage(error.message);
  }
});

document.addEventListener("click", (event) => {
  const subscribeButton = event.target.closest(".subscribe-button");
  const moderateButton = event.target.closest(".moderate-button");

  if (subscribeButton) {
    handleSubscribe(Number(subscribeButton.dataset.orgId)).catch((error) =>
      flashMessage(error.message),
    );
  }

  if (moderateButton) {
    handleModerate(Number(moderateButton.dataset.eventId)).catch((error) =>
      flashMessage(error.message),
    );
  }
});

renderSession();
if (state.user) {
  showSection("app");
  refreshEverything().catch(() => {});
} else {
  showSection("entry");
}

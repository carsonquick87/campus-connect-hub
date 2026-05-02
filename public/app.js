const state = {
  token: localStorage.getItem("asma-token") ?? "",
  user: null,
  users: [],
  organizations: [],
  events: [],
  follows: [],
  notifications: [],
  searchTerm: "",
  searchUsers: [],
  searchOrganizations: [],
  feedMode: "all",
  currentProfile: null,
  openProfileComposer: null,
};

const elements = {
  entryScreen: document.querySelector("#entryScreen"),
  registerPanel: document.querySelector("#registerPanel"),
  loginPanel: document.querySelector("#loginPanel"),
  resetPanel: document.querySelector("#resetPanel"),
  accountPanel: document.querySelector("#accountPanel"),
  appView: document.querySelector("#appView"),
  searchView: document.querySelector("#searchView"),
  profileView: document.querySelector("#profileView"),
  entryCreateAccount: document.querySelector("#entryCreateAccount"),
  entryLogin: document.querySelector("#entryLogin"),
  backToEntryFromRegister: document.querySelector("#backToEntryFromRegister"),
  backToEntryFromLogin: document.querySelector("#backToEntryFromLogin"),
  toResetPassword: document.querySelector("#toResetPassword"),
  backToLoginFromReset: document.querySelector("#backToLoginFromReset"),
  verifyOtpSection: document.querySelector("#verifyOtpSection"),
  switchToLogin: document.querySelector("#switchToLogin"),
  switchToRegister: document.querySelector("#switchToRegister"),
  profileAvatar: document.querySelector("#profileAvatar"),
  sessionName: document.querySelector("#sessionName"),
  sessionRole: document.querySelector("#sessionRole"),
  searchForm: document.querySelector("#searchForm"),
  searchInput: document.querySelector("#searchInput"),
  searchResultsHeading: document.querySelector("#searchResultsHeading"),
  searchResultsMeta: document.querySelector("#searchResultsMeta"),
  searchUsersList: document.querySelector("#searchUsersList"),
  searchOrganizationsList: document.querySelector("#searchOrganizationsList"),
  backToHomeFromSearchButton: document.querySelector("#backToHomeFromSearchButton"),
  settingsMenuButton: document.querySelector("#settingsMenuButton"),
  settingsMenu: document.querySelector("#settingsMenu"),
  settingsManageAccountButton: document.querySelector("#settingsManageAccountButton"),
  settingsLogoutButton: document.querySelector("#settingsLogoutButton"),
  showAllPostsButton: document.querySelector("#showAllPostsButton"),
  showFollowedPostsButton: document.querySelector("#showFollowedPostsButton"),
  feedList: document.querySelector("#feedList"),
  subscriptionList: document.querySelector("#subscriptionList"),
  notificationList: document.querySelector("#notificationList"),
  toastContainer: document.querySelector("#toastContainer"),
  registerForm: document.querySelector("#registerForm"),
  registerError: document.querySelector("#registerError"),
  loginForm: document.querySelector("#loginForm"),
  loginError: document.querySelector("#loginError"),
  forgotPasswordForm: document.querySelector("#forgotPasswordForm"),
  verifyOtpForm: document.querySelector("#verifyOtpForm"),
  organizationForm: document.querySelector("#organizationForm"),
  eventForm: document.querySelector("#eventForm"),
  eventOrganizationSelect: document.querySelector("#eventOrganizationSelect"),
  postImageFileInput: document.querySelector("#postImageFileInput"),
  openOwnProfileButton: document.querySelector("#openOwnProfileButton"),
  accountInfoForm: document.querySelector("#accountInfoForm"),
  accountInfoError: document.querySelector("#accountInfoError"),
  accountAvatarPreview: document.querySelector("#accountAvatarPreview"),
  changePasswordForm: document.querySelector("#changePasswordForm"),
  changePasswordError: document.querySelector("#changePasswordError"),
  avatarFileInput: document.querySelector("#avatarFileInput"),
  bannerFileInput: document.querySelector("#bannerFileInput"),
  backToAppFromAccount: document.querySelector("#backToAppFromAccount"),
  registerPasswordInput: document.querySelector("#registerPasswordInput"),
  registerConfirmPasswordInput: document.querySelector("#registerConfirmPasswordInput"),
  registerShowPassword: document.querySelector("#registerShowPassword"),
  loginPasswordInput: document.querySelector("#loginPasswordInput"),
  loginShowPassword: document.querySelector("#loginShowPassword"),
  backToHomeButton: document.querySelector("#backToHomeButton"),
  profilePageTitle: document.querySelector("#profilePageTitle"),
  profilePageBanner: document.querySelector("#profilePageBanner"),
  profilePageAvatar: document.querySelector("#profilePageAvatar"),
  profilePageName: document.querySelector("#profilePageName"),
  profilePageMeta: document.querySelector("#profilePageMeta"),
  followProfileButton: document.querySelector("#followProfileButton"),
  manageProfileFromProfileButton: document.querySelector("#manageProfileFromProfileButton"),
  openCreateOrganizationPanelButton: document.querySelector("#openCreateOrganizationPanelButton"),
  openCreatePostPanelButton: document.querySelector("#openCreatePostPanelButton"),
  closeCreateOrganizationPanelButton: document.querySelector("#closeCreateOrganizationPanelButton"),
  closeCreatePostPanelButton: document.querySelector("#closeCreatePostPanelButton"),
  profileFeedHeading: document.querySelector("#profileFeedHeading"),
  profileFeedSubheading: document.querySelector("#profileFeedSubheading"),
  profileFeedList: document.querySelector("#profileFeedList"),
  profileSidebarTitle: document.querySelector("#profileSidebarTitle"),
  profileSidebarText: document.querySelector("#profileSidebarText"),
  profileSidebarList: document.querySelector("#profileSidebarList"),
  profileOrgComposerCard: document.querySelector("#profileOrgComposerCard"),
  profilePostComposerCard: document.querySelector("#profilePostComposerCard"),
  sessionCover: document.querySelector("#sessionCover"),
  profileManageOrgCard: document.querySelector("#profileManageOrgCard"),
  openManageOrgPanelButton: document.querySelector("#openManageOrgPanelButton"),
  closeManageOrgPanelButton: document.querySelector("#closeManageOrgPanelButton"),
  manageOrgForm: document.querySelector("#manageOrgForm"),
  manageOrgNameInput: document.querySelector("#manageOrgNameInput"),
  manageOrgDescriptionInput: document.querySelector("#manageOrgDescriptionInput"),
  manageOrgAvatarFileInput: document.querySelector("#manageOrgAvatarFileInput"),
  manageOrgBannerFileInput: document.querySelector("#manageOrgBannerFileInput"),
  addOrgAdminForm: document.querySelector("#addOrgAdminForm"),
  addOrgAdminEmailInput: document.querySelector("#addOrgAdminEmailInput"),
  deleteOrganizationButton: document.querySelector("#deleteOrganizationButton"),
};

const createNoopElement = () => {
  const noop = {
    addEventListener: () => {},
    setAttribute: () => {},
    focus: () => {},
    appendChild: () => {},
    remove: () => {},
    reset: () => {},
    closest: () => null,
    querySelector: () => noop,
    classList: {
      add: () => {},
      remove: () => {},
      toggle: () => {},
      contains: () => false,
    },
    style: {},
    dataset: {},
    value: "",
    textContent: "",
    innerHTML: "",
  };
  return noop;
};

for (const key of Object.keys(elements)) {
  if (!elements[key]) {
    elements[key] = createNoopElement();
  }
}

let pendingAvatarDataUrl = null;
let pendingBannerDataUrl = null;
let pendingPostImageDataUrl = null;
let pendingOrgAvatarDataUrl = null;
let pendingOrgBannerDataUrl = null;

const safeStorageSet = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    try {
      localStorage.removeItem("asma-user");
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
};

const flashMessage = (message, type = "error") => {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-out");
    setTimeout(() => toast.remove(), 280);
  }, 3200);
};

const showFormError = (errorEl, message) => {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
};

const hideFormError = (errorEl) => {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

const closeSettingsMenu = () => {
  elements.settingsMenu.classList.add("hidden");
  elements.settingsMenuButton.setAttribute("aria-expanded", "false");
};

const applyFeedScrollLock = () => {
  const inFeedView =
    !elements.appView.classList.contains("hidden") ||
    !elements.profileView.classList.contains("hidden");
  const lockFeedScroll = inFeedView && window.innerWidth > 1180;
  document.body.classList.toggle("feed-scroll-lock", lockFeedScroll);
};

const showSection = (section) => {
  const toggleIfPresent = (node, hidden) => {
    if (node) {
      node.classList.toggle("hidden", hidden);
    }
  };

  toggleIfPresent(elements.entryScreen, section !== "entry");
  toggleIfPresent(elements.registerPanel, section !== "register");
  toggleIfPresent(elements.loginPanel, section !== "login");
  toggleIfPresent(elements.resetPanel, section !== "reset");
  toggleIfPresent(elements.accountPanel, section !== "account");
  toggleIfPresent(elements.appView, section !== "app");
  if (elements.searchView) {
    elements.searchView.classList.toggle("hidden", section !== "search");
  }
  toggleIfPresent(elements.profileView, section !== "profile");

  applyFeedScrollLock();

};

const initialsFromName = (name) =>
  (name || "")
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

  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed.");
  }

  return payload;
};

const normalizeFollow = (follow) => ({
  ...follow,
  targetType: follow.targetType ?? "organization",
  targetId: follow.targetId ?? follow.organizationId,
});

const getFollowedSet = (targetType) =>
  new Set(
    state.follows
      .filter((follow) => follow.targetType === targetType)
      .map((follow) => follow.targetId),
  );

const parseTokenPayload = (token) => {
  if (!token) return null;
  const [, payloadPart] = token.split(".");
  if (!payloadPart) return null;

  try {
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

const syncCurrentUserFromLoadedUsers = () => {
  if (!state.token) {
    state.user = null;
    return;
  }

  const tokenPayload = parseTokenPayload(state.token);
  const tokenUserId = Number(tokenPayload?.sub);

  if (Number.isInteger(tokenUserId) && tokenUserId > 0) {
    const byId = state.users.find((user) => user.id === tokenUserId);
    if (byId) {
      state.user = byId;
      return;
    }
  }

  if (state.user?.id) {
    const byExistingId = state.users.find((user) => user.id === state.user.id);
    if (byExistingId) {
      state.user = byExistingId;
    }
  }
};

const saveSession = (payload) => {
  state.token = payload.token;
  state.user = payload.user;
  safeStorageSet("asma-token", state.token);
  localStorage.removeItem("asma-user");
  renderSessionCard();
};

const clearSession = () => {
  state.token = "";
  state.user = null;
  localStorage.removeItem("asma-token");
  localStorage.removeItem("asma-user");
  renderSessionCard();
};

const renderSessionCard = () => {
  if (!elements.sessionName || !elements.sessionRole || !elements.profileAvatar) {
    return;
  }

  const displayName = state.user
    ? `${state.user.firstName ?? ""} ${state.user.lastName ?? ""}`.trim() || state.user.name
    : "Guest";

  elements.sessionName.textContent = displayName;
  elements.sessionRole.textContent = state.user
    ? state.user.bio?.trim() || "Campus user"
    : "Log in to post and follow";

  if (state.user?.profilePictureUrl) {
    elements.profileAvatar.style.backgroundImage = `url('${state.user.profilePictureUrl}')`;
    elements.profileAvatar.style.backgroundSize = "cover";
    elements.profileAvatar.style.backgroundPosition = "center";
    elements.profileAvatar.textContent = "";
  } else {
    elements.profileAvatar.style.backgroundImage = "";
    elements.profileAvatar.textContent = initialsFromName(displayName);
  }

  if (elements.sessionCover) {
    if (state.user?.bannerUrl) {
      elements.sessionCover.style.backgroundImage = `url('${state.user.bannerUrl}')`;
      elements.sessionCover.style.backgroundSize = "cover";
      elements.sessionCover.style.backgroundPosition = "center";
    } else {
      elements.sessionCover.style.backgroundImage = "";
      elements.sessionCover.style.backgroundSize = "";
      elements.sessionCover.style.backgroundPosition = "";
    }
  }
};

const renderFeedToggle = () => {
  if (elements.showAllPostsButton) {
    elements.showAllPostsButton.classList.toggle("active-filter", state.feedMode === "all");
  }
  if (elements.showFollowedPostsButton) {
    elements.showFollowedPostsButton.classList.toggle("active-filter", state.feedMode === "followed");
  }
};

const canManageOrganization = (organizationId) => {
  if (!state.user) return false;
  const organization = state.organizations.find((item) => item.id === organizationId);
  if (!organization) return false;
  const adminIds = Array.isArray(organization.adminUserIds)
    ? organization.adminUserIds
    : [organization.ownerUserId];
  return adminIds.includes(state.user.id);
};

const renderPostCards = (events, container, { showProfileLinks = true } = {}) => {
  if (!events.length) {
    container.innerHTML =
      '<div class="empty-state"><h3>No posts found</h3><p>There are no posts to show right now.</p></div>';
    return;
  }

  container.innerHTML = events
    .map((event) => {
      const isOrgPost = Boolean(event.organizationId);
      const org = isOrgPost
        ? state.organizations.find((item) => item.id === event.organizationId)
        : null;
      const user = state.users.find((item) => item.id === event.createdByUserId);
      const authorName = isOrgPost ? org?.name ?? event.organizationName : user?.name ?? "User";
      const authorType = isOrgPost ? "organization" : "user";
      const authorId = isOrgPost ? event.organizationId : event.createdByUserId;
      const authorAvatarUrl = isOrgPost ? (org?.profilePictureUrl ?? "") : (user?.profilePictureUrl ?? "");
      const posterName = user?.name ?? "User";

      const canRemove = state.user && (
        event.createdByUserId === state.user.id ||
        (event.organizationId && canManageOrganization(event.organizationId))
      );

      const image = event.imageUrl
        ? `<img class="feed-image" src="${event.imageUrl}" alt="${event.title}" />`
        : "";

      const authorMarkup = showProfileLinks
        ? `<button class="text-button open-profile-link feed-author-primary" type="button" data-type="${authorType}" data-id="${authorId}">${authorName}</button>`
        : `<strong class="feed-author-primary">${authorName}</strong>`;

      const posterMarkup = showProfileLinks
        ? `<button class="text-button open-profile-link feed-author-secondary-link" type="button" data-type="user" data-id="${event.createdByUserId}">${posterName}</button>`
        : `<span class="feed-author-secondary-link">${posterName}</span>`;

      const authorSecondaryMarkup = isOrgPost
        ? `<span class="feed-author-secondary-inline">- ${posterMarkup}</span>`
        : "";

      return `
        <article class="feed-card">
          <div class="feed-card-top">
            <div class="feed-author">
              ${authorAvatarUrl ? `<img class="feed-author-badge feed-author-avatar" src="${authorAvatarUrl}" alt="${authorName}" />` : `<div class="feed-author-badge">${initialsFromName(authorName)}</div>`}
              <div class="feed-author-lines">
                <p>${authorMarkup}${authorSecondaryMarkup}</p>
              </div>
            </div>
            <small class="feed-post-date">${formatDate(event.createdAt)}</small>
          </div>
          ${image}
          <div class="feed-caption">
            <div>
              <h3>${event.title}</h3>
            </div>
            <p>${event.description}</p>
            ${canRemove ? `<div class="feed-actions"><button class="inline-action remove-own-button" data-event-id="${event.id}">Delete post</button></div>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
};

const renderHomeFeed = () => {
  let events = [...state.events];

  if (state.user) {
    events = events.filter((event) => event.createdByUserId !== state.user.id);
  }

  if (state.feedMode === "followed") {
    if (!state.user) {
      elements.feedList.innerHTML =
        '<div class="empty-state"><h3>Log in required</h3><p>Log in to view followed posts.</p></div>';
      renderFeedToggle();
      return;
    }

    const followedUsers = getFollowedSet("user");
    const followedOrgs = getFollowedSet("organization");
    events = events.filter((event) =>
      event.organizationId ? followedOrgs.has(event.organizationId) : followedUsers.has(event.createdByUserId),
    );
  }

  events.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  renderPostCards(events, elements.feedList);
  renderFeedToggle();
};

const renderFollows = () => {
  if (!state.user) {
    elements.subscriptionList.innerHTML =
      '<div class="empty-state"><p>Log in to see followed pages.</p></div>';
    return;
  }

  if (!state.follows.length) {
    elements.subscriptionList.innerHTML =
      '<div class="empty-state"><p>Not following anyone yet.</p></div>';
    return;
  }

  elements.subscriptionList.innerHTML = state.follows
    .map((follow) => {
      if (follow.targetType === "user") {
        const user = state.users.find((item) => item.id === follow.targetId);
        const userName = user?.name ?? `User #${follow.targetId}`;
        return `
          <button class="compact-item profile-list-link open-profile-link" type="button" data-type="user" data-id="${follow.targetId}">
            <div class="profile-list-row">
              ${user?.profilePictureUrl ? `<img class="mini-avatar" src="${user.profilePictureUrl}" alt="${userName}" />` : `<div class="mini-avatar">${initialsFromName(userName)}</div>`}
              <div><h4>${userName}</h4></div>
            </div>
          </button>
        `;
      }

      const organization = state.organizations.find((item) => item.id === follow.targetId);
      const orgName = organization?.name ?? `Organization #${follow.targetId}`;
      return `
        <button class="compact-item profile-list-link open-profile-link" type="button" data-type="organization" data-id="${follow.targetId}">
          <div class="profile-list-row">
            ${organization?.profilePictureUrl ? `<img class="mini-avatar" src="${organization.profilePictureUrl}" alt="${orgName}" />` : `<div class="mini-avatar">${initialsFromName(orgName)}</div>`}
            <div><h4>${orgName}</h4></div>
          </div>
        </button>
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
          <p>${formatDate(notification.createdAt)}</p>
        </div>
      `,
    )
    .join("");
};

const renderOrganizationSelect = () => {
  if (!state.user) {
    elements.eventOrganizationSelect.innerHTML =
      '<option value="">Post on your personal page</option>';
    return;
  }

  const adminOrganizations = state.organizations.filter((organization) =>
    canManageOrganization(organization.id),
  );

  elements.eventOrganizationSelect.innerHTML = [
    '<option value="">Post on your personal page</option>',
    ...adminOrganizations.map(
      (organization) => `<option value="${organization.id}">${organization.name}</option>`,
    ),
  ].join("");
};

const renderProfilePage = () => {
  if (!state.currentProfile) return;

  const { type, id } = state.currentProfile;
  const isOwnUser = type === "user" && state.user?.id === id;
  elements.manageProfileFromProfileButton.classList.toggle("hidden", !isOwnUser);

  let canOpenOrgComposer = isOwnUser;
  let canOpenPostComposer = isOwnUser;

  if (type === "organization") {
    canOpenPostComposer = canManageOrganization(id);
  }

  const isOrgAdmin = type === "organization" && canManageOrganization(id);
  elements.openManageOrgPanelButton.classList.toggle("hidden", !isOrgAdmin);
  elements.openCreateOrganizationPanelButton.classList.toggle("hidden", !canOpenOrgComposer);
  elements.openCreatePostPanelButton.classList.toggle("hidden", !canOpenPostComposer);
  elements.profileOrgComposerCard.classList.toggle(
    "hidden",
    !(canOpenOrgComposer && state.openProfileComposer === "organization"),
  );
  elements.profilePostComposerCard.classList.toggle(
    "hidden",
    !(canOpenPostComposer && state.openProfileComposer === "post"),
  );
  elements.profileManageOrgCard.classList.toggle(
    "hidden",
    !(isOrgAdmin && state.openProfileComposer === "manageOrg"),
  );

  if (type === "user") {
    const profileUser = state.users.find((item) => item.id === id);
    if (!profileUser) return;

    const profileName = profileUser.name || `${profileUser.firstName} ${profileUser.lastName}`.trim();

    elements.profilePageTitle.textContent = profileName;
    elements.profilePageName.textContent = profileName;
    elements.profilePageMeta.textContent = profileUser.bio || "Campus user";
    elements.profileFeedHeading.textContent = `${profileName}'s posts`;
    elements.profileFeedSubheading.textContent = "Recent posts from this account.";
    elements.profileSidebarTitle.textContent = "Profile details";
    elements.profileSidebarText.textContent = "About this account.";

    if (profileUser.bannerUrl) {
      elements.profilePageBanner.style.backgroundImage = `url('${profileUser.bannerUrl}')`;
      elements.profilePageBanner.style.backgroundSize = "cover";
      elements.profilePageBanner.style.backgroundPosition = "center";
    } else {
      elements.profilePageBanner.style.backgroundImage = "";
      elements.profilePageBanner.style.backgroundSize = "";
      elements.profilePageBanner.style.backgroundPosition = "";
    }

    if (profileUser.profilePictureUrl) {
      elements.profilePageAvatar.style.backgroundImage = `url('${profileUser.profilePictureUrl}')`;
      elements.profilePageAvatar.style.backgroundSize = "cover";
      elements.profilePageAvatar.style.backgroundPosition = "center";
      elements.profilePageAvatar.textContent = "";
    } else {
      elements.profilePageAvatar.style.backgroundImage = "";
      elements.profilePageAvatar.textContent = initialsFromName(profileName);
    }

    const adminOrgs = state.organizations.filter((org) => {
      const adminIds = Array.isArray(org.adminUserIds) ? org.adminUserIds : [org.ownerUserId];
      return adminIds.includes(profileUser.id);
    });

    const followedOrganizations = state.follows
      .filter((follow) => follow.targetType === "organization")
      .map((follow) => {
        const organization = state.organizations.find((item) => item.id === follow.targetId);
        return {
          id: follow.targetId,
          name: organization?.name ?? `Organization #${follow.targetId}`,
          profilePictureUrl: organization?.profilePictureUrl ?? "",
        };
      });

    const followedUsers = state.follows
      .filter((follow) => follow.targetType === "user")
      .map((follow) => {
        const user = state.users.find((item) => item.id === follow.targetId);
        return {
          id: follow.targetId,
          name: user?.name ?? `User #${follow.targetId}`,
          profilePictureUrl: user?.profilePictureUrl ?? "",
        };
      });

    const adminOrgsMarkup = adminOrgs.length
      ? adminOrgs
        .map(
          (org) => `
            <button class="compact-item profile-list-link open-profile-link" type="button" data-type="organization" data-id="${org.id}">
              <div class="profile-list-row">
                ${org.profilePictureUrl ? `<img class="mini-avatar" src="${org.profilePictureUrl}" alt="${org.name}" />` : `<div class="mini-avatar">${initialsFromName(org.name)}</div>`}
                <div>
                  <h4>${org.name}</h4>
                  <p>${org.ownerUserId === profileUser.id ? "Owner" : "Admin"}</p>
                </div>
              </div>
            </button>
          `,
        )
        .join("")
      : '<div class="compact-item"><p>No organizations yet.</p></div>';

    const followedOrgsMarkup = followedOrganizations.length
      ? followedOrganizations
        .map(
          (organization) => `
            <button class="compact-item profile-list-link open-profile-link" type="button" data-type="organization" data-id="${organization.id}">
              <div class="profile-list-row">
                ${organization.profilePictureUrl ? `<img class="mini-avatar" src="${organization.profilePictureUrl}" alt="${organization.name}" />` : `<div class="mini-avatar">${initialsFromName(organization.name)}</div>`}
                <div>
                  <h4>${organization.name}</h4>
                </div>
              </div>
            </button>
          `,
        )
        .join("")
      : '<div class="compact-item"><p>Not following any organizations yet.</p></div>';

    const followedUsersMarkup = followedUsers.length
      ? followedUsers
        .map(
          (user) => `
            <button class="compact-item profile-list-link open-profile-link" type="button" data-type="user" data-id="${user.id}">
              <div class="profile-list-row">
                ${user.profilePictureUrl ? `<img class="mini-avatar" src="${user.profilePictureUrl}" alt="${user.name}" />` : `<div class="mini-avatar">${initialsFromName(user.name)}</div>`}
                <div>
                  <h4>${user.name}</h4>
                </div>
              </div>
            </button>
          `,
        )
        .join("")
      : '<div class="compact-item"><p>Not following any profiles yet.</p></div>';

    elements.profileSidebarList.innerHTML = `
      <div class="compact-item">
        <h4>Bio</h4>
        <p>${profileUser.bio || "No bio yet."}</p>
      </div>
      <div class="follow-scroll-block">
        <h4>Organizations</h4>
        <div class="follow-scroll-list">${adminOrgsMarkup}</div>
      </div>
      <div class="follow-scroll-block">
        <h4>Following organizations</h4>
        <div class="follow-scroll-list">${followedOrgsMarkup}</div>
      </div>
      <div class="follow-scroll-block">
        <h4>Following profiles</h4>
        <div class="follow-scroll-list">${followedUsersMarkup}</div>
      </div>
    `;

    const posts = state.events
      .filter((event) => event.createdByUserId === profileUser.id && !event.organizationId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    renderPostCards(posts, elements.profileFeedList, { showProfileLinks: false });

    const canFollow = state.user && state.user.id !== profileUser.id && !getFollowedSet("user").has(profileUser.id);
    elements.followProfileButton.classList.toggle("hidden", !canFollow);
    elements.followProfileButton.dataset.type = "user";
    elements.followProfileButton.dataset.id = String(profileUser.id);
    return;
  }

  const organization = state.organizations.find((item) => item.id === id);
  if (!organization) return;

  elements.profilePageTitle.textContent = organization.name;
  elements.profilePageName.textContent = organization.name;
  elements.profilePageMeta.textContent = organization.bio || organization.description || "Organization page";
  elements.profileFeedHeading.textContent = `${organization.name} posts`;
  elements.profileFeedSubheading.textContent = "Recent posts from this organization.";
  elements.profileSidebarTitle.textContent = "Organization details";
  elements.profileSidebarText.textContent = "Admins and followers.";

  if (organization.bannerUrl) {
    elements.profilePageBanner.style.backgroundImage = `url('${organization.bannerUrl}')`;
    elements.profilePageBanner.style.backgroundSize = "cover";
    elements.profilePageBanner.style.backgroundPosition = "center";
  } else {
    elements.profilePageBanner.style.backgroundImage = "";
    elements.profilePageBanner.style.backgroundSize = "";
    elements.profilePageBanner.style.backgroundPosition = "";
  }

  if (organization.profilePictureUrl) {
    elements.profilePageAvatar.style.backgroundImage = `url('${organization.profilePictureUrl}')`;
    elements.profilePageAvatar.style.backgroundSize = "cover";
    elements.profilePageAvatar.style.backgroundPosition = "center";
    elements.profilePageAvatar.textContent = "";
  } else {
    elements.profilePageAvatar.style.backgroundImage = "";
    elements.profilePageAvatar.textContent = initialsFromName(organization.name);
  }

  const adminIds = Array.isArray(organization.adminUserIds)
    ? organization.adminUserIds
    : [organization.ownerUserId];
  const admins = adminIds.map((adminId) => {
    const user = state.users.find((item) => item.id === adminId);
    return {
      id: adminId,
      name: user?.name ?? `User #${adminId}`,
      profilePictureUrl: user?.profilePictureUrl ?? "",
    };
  });

  const followers = state.follows
    .filter((follow) => follow.targetType === "organization" && follow.targetId === organization.id)
    .map((follow) => {
      const user = state.users.find((item) => item.id === follow.userId);
      return {
        id: follow.userId,
        name: user?.name ?? `User #${follow.userId}`,
        profilePictureUrl: user?.profilePictureUrl ?? "",
      };
    });

  const isOwner = state.user?.id === organization.ownerUserId;
  const adminMarkup = admins.length
    ? admins
      .map(
        (admin) => `
          <div class="admin-row">
            <button class="compact-item profile-list-link open-profile-link" type="button" data-type="user" data-id="${admin.id}">
              <div class="profile-list-row">
                ${admin.profilePictureUrl ? `<img class="mini-avatar" src="${admin.profilePictureUrl}" alt="${admin.name}" />` : `<div class="mini-avatar">${initialsFromName(admin.name)}</div>`}
                <div>
                  <h4>${admin.name}</h4>
                </div>
              </div>
            </button>
            ${isOwner && admin.id !== organization.ownerUserId ? `<button class="inline-action remove-admin-btn" type="button" data-action="remove-org-admin" data-org-id="${organization.id}" data-user-id="${admin.id}" title="Remove admin">✕</button>` : ""}
          </div>
        `,
      )
      .join("")
    : '<div class="compact-item"><p>No admins listed.</p></div>';

  const followerMarkup = followers.length
    ? followers
      .map(
        (follower) => `
          <button class="compact-item profile-list-link open-profile-link" type="button" data-type="user" data-id="${follower.id}">
            <div class="profile-list-row">
              ${follower.profilePictureUrl ? `<img class="mini-avatar" src="${follower.profilePictureUrl}" alt="${follower.name}" />` : `<div class="mini-avatar">${initialsFromName(follower.name)}</div>`}
              <div>
                <h4>${follower.name}</h4>
              </div>
            </div>
          </button>
        `,
      )
      .join("")
    : '<div class="compact-item"><p>No followers yet.</p></div>';

  elements.profileSidebarList.innerHTML = `
    <div class="follow-scroll-block">
      <h4>Admins</h4>
      <div class="follow-scroll-list">${adminMarkup}</div>
    </div>
    <div class="follow-scroll-block">
      <h4>Followers</h4>
      <div class="follow-scroll-list">${followerMarkup}</div>
    </div>
  `;

  const posts = state.events
    .filter((event) => event.organizationId === organization.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  renderPostCards(posts, elements.profileFeedList, { showProfileLinks: false });

  const canFollow = state.user && !getFollowedSet("organization").has(organization.id);
  elements.followProfileButton.classList.toggle("hidden", !canFollow);
  elements.followProfileButton.dataset.type = "organization";
  elements.followProfileButton.dataset.id = String(organization.id);
};

const openProfile = (type, id) => {
  state.currentProfile = { type, id: Number(id) };
  state.openProfileComposer = null;
  renderProfilePage();
  showSection("profile");
};

const renderSearchResults = () => {
  if (!elements.searchResultsHeading || !elements.searchResultsMeta || !elements.searchUsersList || !elements.searchOrganizationsList) {
    return;
  }

  const query = state.searchTerm || "";
  elements.searchResultsHeading.textContent = `Results for "${query}"`;
  elements.searchResultsMeta.textContent = `${state.searchUsers.length} people and ${state.searchOrganizations.length} organizations found.`;

  elements.searchUsersList.innerHTML = state.searchUsers.length
    ? state.searchUsers
      .map((user) => {
        const userName = user.name || `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || `User #${user.id}`;
        return `
          <button class="compact-item profile-list-link open-profile-link" type="button" data-type="user" data-id="${user.id}">
            <div class="profile-list-row">
              ${user.profilePictureUrl ? `<img class="mini-avatar" src="${user.profilePictureUrl}" alt="${userName}" />` : `<div class="mini-avatar">${initialsFromName(userName)}</div>`}
              <div><h4>${userName}</h4></div>
            </div>
          </button>
        `;
      })
      .join("")
    : '<div class="compact-item"><p>No people found.</p></div>';

  elements.searchOrganizationsList.innerHTML = state.searchOrganizations.length
    ? state.searchOrganizations
      .map((organization) => {
        const orgName = organization.name ?? `Organization #${organization.id}`;
        return `
          <button class="compact-item profile-list-link open-profile-link" type="button" data-type="organization" data-id="${organization.id}">
            <div class="profile-list-row">
              ${organization.profilePictureUrl ? `<img class="mini-avatar" src="${organization.profilePictureUrl}" alt="${orgName}" />` : `<div class="mini-avatar">${initialsFromName(orgName)}</div>`}
              <div><h4>${orgName}</h4></div>
            </div>
          </button>
        `;
      })
      .join("")
    : '<div class="compact-item"><p>No organizations found.</p></div>';
};

const runSearch = async (rawTerm) => {
  const term = rawTerm.trim();
  if (!term) {
    flashMessage("Type a person or organization name to search.");
    return;
  }

  if (!elements.searchView) {
    flashMessage("Search is unavailable right now. Refresh the page and try again.");
    return;
  }

  state.searchTerm = term;
  const query = `?q=${encodeURIComponent(term)}`;
  const [users, organizations] = await Promise.all([
    api(`/users${query}`),
    api(`/organizations${query}`),
  ]);

  state.searchUsers = users;
  state.searchOrganizations = organizations;
  renderSearchResults();
  showSection("search");
};

const loadUsers = async () => {
  state.users = await api("/users");
};

const loadOrganizations = async () => {
  state.organizations = await api("/organizations");
};

const loadFeed = async () => {
  state.events = await api("/events");
};

const loadFollows = async () => {
  if (!state.token) {
    state.follows = [];
    return;
  }

  const follows = await api("/follows");
  state.follows = follows.map(normalizeFollow);
};

const loadNotifications = async () => {
  if (!state.token) {
    state.notifications = [];
    return;
  }

  state.notifications = await api("/notifications");
};

const refreshAllData = async () => {
  await Promise.all([loadUsers(), loadOrganizations(), loadFeed()]);
  syncCurrentUserFromLoadedUsers();
  await Promise.all([loadFollows(), loadNotifications()]);
  renderSessionCard();
  renderHomeFeed();
  renderFollows();
  renderNotifications();
  renderOrganizationSelect();
  if (state.currentProfile) renderProfilePage();
};

const followTarget = async (targetType, targetId) => {
  if (!state.user) {
    flashMessage("Log in to follow pages.");
    return;
  }

  await api("/follow", { method: "POST", body: { targetType, targetId } });
  await Promise.all([loadFollows(), loadNotifications()]);
  renderFollows();
  renderNotifications();
  renderHomeFeed();
  if (state.currentProfile) renderProfilePage();
};

const removePost = async (eventId) => {
  if (!window.confirm("Delete this post?")) return;
  await api(`/events/${eventId}`, { method: "DELETE", body: {} });
  await loadFeed();
  renderHomeFeed();
  if (state.currentProfile) renderProfilePage();
};

const populateAccountForm = () => {
  elements.accountInfoForm.querySelector('[name="firstName"]').value = state.user?.firstName ?? "";
  elements.accountInfoForm.querySelector('[name="lastName"]').value = state.user?.lastName ?? "";
  elements.accountInfoForm.querySelector('[name="email"]').value = state.user?.email ?? "";
  elements.accountInfoForm.querySelector('[name="bio"]').value = state.user?.bio ?? "";
  pendingAvatarDataUrl = null;
  pendingBannerDataUrl = null;
  elements.avatarFileInput.value = "";
  elements.bannerFileInput.value = "";

  if (state.user?.profilePictureUrl) {
    elements.accountAvatarPreview.style.backgroundImage = `url('${state.user.profilePictureUrl}')`;
    elements.accountAvatarPreview.style.backgroundSize = "cover";
    elements.accountAvatarPreview.style.backgroundPosition = "center";
    elements.accountAvatarPreview.textContent = "";
  } else {
    elements.accountAvatarPreview.style.backgroundImage = "";
    elements.accountAvatarPreview.textContent = initialsFromName(state.user?.name ?? "?");
  }
};

elements.registerShowPassword.addEventListener("change", (event) => {
  const visible = Boolean(event.target.checked);
  elements.registerPasswordInput.type = visible ? "text" : "password";
  elements.registerConfirmPasswordInput.type = visible ? "text" : "password";
});

elements.loginShowPassword.addEventListener("change", (event) => {
  elements.loginPasswordInput.type = event.target.checked ? "text" : "password";
});

const submitLoginOnEnter = (event) => {
  if (event.key !== "Enter") {
    return;
  }

  event.preventDefault();
  elements.loginForm.requestSubmit();
};

elements.loginForm.querySelector('input[name="email"]').addEventListener("keydown", submitLoginOnEnter);
elements.loginPasswordInput.addEventListener("keydown", submitLoginOnEnter);

elements.registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideFormError(elements.registerError);
  const values = Object.fromEntries(new FormData(elements.registerForm).entries());

  try {
    const payload = await api("/register", { method: "POST", body: values });
    saveSession(payload);
    elements.registerForm.reset();
    showSection("app");
    await refreshAllData();
  } catch (error) {
    showFormError(elements.registerError, error.message);
  }
});

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideFormError(elements.loginError);
  const values = Object.fromEntries(new FormData(elements.loginForm).entries());

  try {
    const payload = await api("/login", { method: "POST", body: values });
    saveSession(payload);
    elements.loginForm.reset();
    showSection("app");
    await refreshAllData();
  } catch (error) {
    showFormError(elements.loginError, error.message);
  }
});

elements.accountInfoForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideFormError(elements.accountInfoError);

  const values = {};
  for (const [key, value] of new FormData(elements.accountInfoForm).entries()) {
    if (typeof value === "string") values[key] = value;
  }

  if (pendingAvatarDataUrl) values.profilePictureUrl = pendingAvatarDataUrl;
  if (pendingBannerDataUrl) values.bannerUrl = pendingBannerDataUrl;

  try {
    const updated = await api("/account", { method: "PUT", body: values });
    state.user = { ...state.user, ...updated };
    renderSessionCard();
    flashMessage("Account updated.", "success");
    await refreshAllData();
  } catch (error) {
    showFormError(elements.accountInfoError, error.message);
  }
});

elements.changePasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideFormError(elements.changePasswordError);
  const values = Object.fromEntries(new FormData(elements.changePasswordForm).entries());

  try {
    const result = await api("/account/password", { method: "PUT", body: values });
    elements.changePasswordForm.reset();
    flashMessage(result.message, "success");
  } catch (error) {
    showFormError(elements.changePasswordError, error.message);
  }
});

elements.organizationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.user) {
    flashMessage("Log in to create organizations.");
    return;
  }

  const values = Object.fromEntries(new FormData(elements.organizationForm).entries());

  try {
    const created = await api("/organizations", { method: "POST", body: values });
    elements.organizationForm.reset();
    await refreshAllData();
    flashMessage("Organization created.", "success");
    openProfile("organization", created.id);
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.eventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.user) {
    flashMessage("Log in to create posts.");
    return;
  }

  const values = Object.fromEntries(new FormData(elements.eventForm).entries());

  try {
    await api("/events", {
      method: "POST",
      body: {
        title: values.title,
        description: values.description,
        organizationId: values.organizationId ? Number(values.organizationId) : null,
        imageUrl: pendingPostImageDataUrl ?? "",
      },
    });

    elements.eventForm.reset();
    elements.postImageFileInput.value = "";
    pendingPostImageDataUrl = null;
    state.openProfileComposer = null;
    await refreshAllData();
    flashMessage("Post shared.", "success");
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.settingsLogoutButton.addEventListener("click", async () => {
  closeSettingsMenu();
  clearSession();
  state.follows = [];
  state.notifications = [];
  state.currentProfile = null;
  showSection("entry");
  await refreshAllData();
});

elements.entryCreateAccount.addEventListener("click", () => {
  showSection("register");
  elements.registerForm.querySelector('input[name="firstName"]').focus();
});

elements.entryLogin.addEventListener("click", () => {
  showSection("login");
  elements.loginForm.querySelector('input[name="email"]').focus();
});

elements.backToEntryFromRegister.addEventListener("click", () => showSection("entry"));
elements.backToEntryFromLogin.addEventListener("click", () => showSection("entry"));

elements.switchToLogin.addEventListener("click", () => {
  showSection("login");
  elements.loginForm.querySelector('input[name="email"]').focus();
});

elements.switchToRegister.addEventListener("click", () => {
  showSection("register");
  elements.registerForm.querySelector('input[name="firstName"]').focus();
});

elements.openOwnProfileButton.addEventListener("click", () => {
  if (!state.user) {
    flashMessage("Log in first to open your profile.");
    return;
  }
  openProfile("user", state.user.id);
});

elements.settingsManageAccountButton.addEventListener("click", () => {
  closeSettingsMenu();
  populateAccountForm();
  showSection("account");
});

elements.manageProfileFromProfileButton.addEventListener("click", () => {
  populateAccountForm();
  showSection("account");
});

elements.openCreateOrganizationPanelButton.addEventListener("click", () => {
  state.openProfileComposer = "organization";
  renderProfilePage();
});

elements.openCreatePostPanelButton.addEventListener("click", () => {
  state.openProfileComposer = "post";
  renderProfilePage();
});

elements.closeCreateOrganizationPanelButton.addEventListener("click", () => {
  state.openProfileComposer = null;
  renderProfilePage();
});

elements.closeCreatePostPanelButton.addEventListener("click", () => {
  state.openProfileComposer = null;
  renderProfilePage();
});

elements.settingsMenuButton.addEventListener("click", (event) => {
  event.stopPropagation();
  const isHidden = elements.settingsMenu.classList.contains("hidden");
  elements.settingsMenu.classList.toggle("hidden", !isHidden);
  elements.settingsMenuButton.setAttribute("aria-expanded", isHidden ? "true" : "false");
});

elements.backToAppFromAccount.addEventListener("click", () => showSection("app"));
elements.backToHomeButton.addEventListener("click", () => showSection("app"));

elements.showAllPostsButton.addEventListener("click", () => {
  state.feedMode = "all";
  renderHomeFeed();
});

elements.showFollowedPostsButton.addEventListener("click", () => {
  state.feedMode = "followed";
  renderHomeFeed();
});

elements.followProfileButton.addEventListener("click", async () => {
  const targetType = elements.followProfileButton.dataset.type;
  const targetId = Number(elements.followProfileButton.dataset.id);
  try {
    await followTarget(targetType, targetId);
    renderProfilePage();
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.avatarFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    pendingAvatarDataUrl = null;
    return;
  }

  try {
    pendingAvatarDataUrl = await readFileAsDataUrl(file);
    elements.accountAvatarPreview.style.backgroundImage = `url('${pendingAvatarDataUrl}')`;
    elements.accountAvatarPreview.style.backgroundSize = "cover";
    elements.accountAvatarPreview.style.backgroundPosition = "center";
    elements.accountAvatarPreview.textContent = "";
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.bannerFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    pendingBannerDataUrl = null;
    return;
  }

  try {
    pendingBannerDataUrl = await readFileAsDataUrl(file);
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.postImageFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    pendingPostImageDataUrl = null;
    return;
  }

  try {
    pendingPostImageDataUrl = await readFileAsDataUrl(file);
  } catch (error) {
    flashMessage(error.message);
  }
});

if (elements.searchForm && elements.searchInput) {
  elements.searchForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await runSearch(elements.searchInput.value);
    } catch (error) {
      flashMessage(error.message);
    }
  });
}

if (elements.backToHomeFromSearchButton) {
  elements.backToHomeFromSearchButton.addEventListener("click", () => showSection("app"));
}

document.addEventListener("click", (event) => {
  if (!event.target.closest(".settings-menu-wrap")) {
    closeSettingsMenu();
  }

  const removeOwnButton = event.target.closest(".remove-own-button");
  const openProfileLink = event.target.closest(".open-profile-link");
  const removeAdminButton = event.target.closest("[data-action='remove-org-admin']");

  if (removeOwnButton) {
    removePost(Number(removeOwnButton.dataset.eventId)).catch((error) => flashMessage(error.message));
  }

  if (openProfileLink) {
    openProfile(openProfileLink.dataset.type, Number(openProfileLink.dataset.id));
  }

  if (removeAdminButton) {
    const orgId = Number(removeAdminButton.dataset.orgId);
    const userId = Number(removeAdminButton.dataset.userId);
    api(`/organizations/${orgId}/admins/${userId}`, { method: "DELETE" })
      .then(() => refreshAllData())
      .catch((error) => flashMessage(error.message));
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !elements.settingsMenu.classList.contains("hidden")) {
    closeSettingsMenu();
    elements.settingsMenuButton.focus();
  }
});

window.addEventListener("resize", applyFeedScrollLock);

elements.toResetPassword.addEventListener("click", () => {
  showSection("reset");
  elements.forgotPasswordForm.querySelector('input[name="email"]').focus();
});

elements.backToLoginFromReset.addEventListener("click", () => {
  elements.verifyOtpSection.classList.add("hidden");
  showSection("login");
});

elements.forgotPasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.forgotPasswordForm).entries());

  try {
    const payload = await api("/forgot-password/request-otp", { method: "POST", body: values });
    elements.forgotPasswordForm.reset();
    elements.verifyOtpForm.querySelector('[name="email"]').value = values.email;
    elements.verifyOtpSection.classList.remove("hidden");
    flashMessage(
      payload.previewOtp
        ? `${payload.message} OTP Preview: ${payload.previewOtp}`
        : payload.message,
      "success",
    );
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.verifyOtpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(elements.verifyOtpForm).entries());

  try {
    const payload = await api("/forgot-password/verify-otp", { method: "POST", body: values });
    elements.verifyOtpForm.reset();
    elements.verifyOtpSection.classList.add("hidden");
    flashMessage(payload.message, "success");
    showSection("login");
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.openManageOrgPanelButton.addEventListener("click", () => {
  const { type, id } = state.currentProfile ?? {};
  if (type !== "organization") return;
  const org = state.organizations.find((item) => item.id === id);
  if (!org) return;
  elements.manageOrgNameInput.value = org.name;
  elements.manageOrgDescriptionInput.value = org.description || org.bio || "";
  pendingOrgAvatarDataUrl = null;
  pendingOrgBannerDataUrl = null;
  elements.manageOrgAvatarFileInput.value = "";
  elements.manageOrgBannerFileInput.value = "";
  state.openProfileComposer = "manageOrg";
  renderProfilePage();
});

elements.closeManageOrgPanelButton.addEventListener("click", () => {
  state.openProfileComposer = null;
  renderProfilePage();
});

elements.manageOrgForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const orgId = state.currentProfile?.id;
  if (!orgId) return;
  const values = Object.fromEntries(new FormData(elements.manageOrgForm).entries());
  if (pendingOrgAvatarDataUrl) values.profilePictureUrl = pendingOrgAvatarDataUrl;
  if (pendingOrgBannerDataUrl) values.bannerUrl = pendingOrgBannerDataUrl;
  try {
    await api(`/organizations/${orgId}`, { method: "PUT", body: values });
    pendingOrgAvatarDataUrl = null;
    pendingOrgBannerDataUrl = null;
    state.openProfileComposer = null;
    await refreshAllData();
    flashMessage("Organization updated.", "success");
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.addOrgAdminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const orgId = state.currentProfile?.id;
  if (!orgId) return;
  const email = elements.addOrgAdminEmailInput.value.trim();
  const targetUser = state.users.find((u) => u.email === email);
  if (!targetUser) {
    flashMessage("No user found with that email.");
    return;
  }
  try {
    await api(`/organizations/${orgId}/admins`, { method: "POST", body: { userId: targetUser.id } });
    elements.addOrgAdminForm.reset();
    await refreshAllData();
    flashMessage("Admin added.", "success");
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.deleteOrganizationButton.addEventListener("click", async () => {
  const orgId = state.currentProfile?.id;
  if (!orgId) return;
  if (!window.confirm("Delete this organization? This cannot be undone.")) return;
  try {
    await api(`/organizations/${orgId}`, { method: "DELETE" });
    state.currentProfile = null;
    await refreshAllData();
    showSection("app");
    flashMessage("Organization deleted.", "success");
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.manageOrgAvatarFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) { pendingOrgAvatarDataUrl = null; return; }
  try {
    pendingOrgAvatarDataUrl = await readFileAsDataUrl(file);
  } catch (error) {
    flashMessage(error.message);
  }
});

elements.manageOrgBannerFileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) { pendingOrgBannerDataUrl = null; return; }
  try {
    pendingOrgBannerDataUrl = await readFileAsDataUrl(file);
  } catch (error) {
    flashMessage(error.message);
  }
});

renderSessionCard();
renderFeedToggle();
localStorage.removeItem("asma-user");
if (state.token) {
  showSection("app");
  refreshAllData().catch((error) => {
    clearSession();
    showSection("entry");
    flashMessage(error.message || "Session expired. Please log in again.");
  });
} else {
  showSection("entry");
}

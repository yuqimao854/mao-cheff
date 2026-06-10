const { ROLES, hasPermission, getRoleLabel } = require("./roles");

const SESSION_KEY = "session";

const TAB_PAGES = new Set([
  "/pages/menu/menu",
  "/pages/wishes/wishes",
  "/pages/cooking/cooking",
  "/pages/reviews/reviews",
]);

function navigateAway(url) {
  if (TAB_PAGES.has(url)) {
    wx.switchTab({ url });
    return;
  }
  wx.redirectTo({ url });
}

function getSession() {
  try {
    return wx.getStorageSync(SESSION_KEY) || null;
  } catch (e) {
    return null;
  }
}

function setSession(session) {
  wx.setStorageSync(SESSION_KEY, session);
  const app = getApp();
  if (app) {
    app.globalData.session = session;
  }
}

function clearSession() {
  wx.removeStorageSync(SESSION_KEY);
  const app = getApp();
  if (app) {
    app.globalData.session = null;
  }
}

function isLoggedIn() {
  const session = getSession();
  return !!(session && session.role);
}

function loginAsGuest() {
  const session = {
    role: ROLES.GUEST,
    nickName: "游客",
    avatarUrl: "",
    loginAt: Date.now(),
  };
  setSession(session);
  return session;
}

function loginAsUser({ nickName, avatarUrl = "" }) {
  const session = {
    role: ROLES.USER,
    nickName: (nickName || "").trim(),
    avatarUrl,
    loginAt: Date.now(),
  };
  setSession(session);
  return session;
}

function can(permission) {
  const session = getSession();
  if (!session) return false;
  return hasPermission(session.role, permission);
}

function requireLogin() {
  const session = getSession();
  if (session && session.role) {
    return session;
  }
  wx.reLaunch({ url: "/pages/home/home" });
  return null;
}

function requirePermission(permission, redirectUrl = "/pages/menu/menu") {
  const session = requireLogin();
  if (!session) return null;

  if (!hasPermission(session.role, permission)) {
    wx.showToast({ title: "暂无权限", icon: "none" });
    if (redirectUrl) {
      setTimeout(() => {
        navigateAway(redirectUrl);
      }, 600);
    }
    return null;
  }
  return session;
}

// 兼容旧代码中的 getUserInfo 调用
function getUserInfo() {
  return getSession();
}

module.exports = {
  SESSION_KEY,
  ROLES,
  getSession,
  setSession,
  clearSession,
  isLoggedIn,
  loginAsGuest,
  loginAsUser,
  can,
  requireLogin,
  requirePermission,
  getUserInfo,
  getRoleLabel,
};

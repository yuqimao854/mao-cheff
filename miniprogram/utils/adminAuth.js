const { ROLES, hasPermission } = require("./roles");

const ADMIN_SESSION_KEY = "adminSession";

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

function getAdminSession() {
  try {
    return wx.getStorageSync(ADMIN_SESSION_KEY) || null;
  } catch (e) {
    return null;
  }
}

function loginAsAdmin({ nickName = "管理员", avatarUrl = "" } = {}) {
  const session = {
    role: ROLES.ADMIN,
    nickName,
    avatarUrl,
    loginAt: Date.now(),
  };
  wx.setStorageSync(ADMIN_SESSION_KEY, session);
  const app = getApp();
  if (app) {
    app.globalData.adminSession = session;
  }
  return session;
}

function clearAdminSession() {
  wx.removeStorageSync(ADMIN_SESSION_KEY);
  const app = getApp();
  if (app) {
    app.globalData.adminSession = null;
  }
}

function isAdminLoggedIn() {
  const session = getAdminSession();
  return !!(session && session.role === ROLES.ADMIN);
}

function canAdmin(permission) {
  const session = getAdminSession();
  if (!session) return false;
  return hasPermission(session.role, permission);
}

function requireAdmin(permission, redirectUrl = "/pages/menu/menu") {
  if (!isAdminLoggedIn()) {
    wx.showToast({ title: "请先验证管理员", icon: "none" });
    setTimeout(() => {
      wx.redirectTo({ url: "/pages/admin/login" });
    }, 600);
    return null;
  }

  if (!canAdmin(permission)) {
    wx.showToast({ title: "暂无权限", icon: "none" });
    if (redirectUrl) {
      setTimeout(() => {
        navigateAway(redirectUrl);
      }, 600);
    }
    return null;
  }

  return getAdminSession();
}

module.exports = {
  ADMIN_SESSION_KEY,
  getAdminSession,
  loginAsAdmin,
  clearAdminSession,
  isAdminLoggedIn,
  canAdmin,
  requireAdmin,
};

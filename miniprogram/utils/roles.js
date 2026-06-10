const ROLES = {
  GUEST: "guest",
  USER: "user",
  ADMIN: "admin",
};

const ROLE_LABELS = {
  guest: "游客",
  user: "用户",
  admin: "管理员",
};

const PERMISSIONS = {
  BROWSE_MENU: [ROLES.GUEST, ROLES.USER, ROLES.ADMIN],
  PLACE_ORDER: [ROLES.GUEST, ROLES.USER, ROLES.ADMIN],
  VIEW_ORDERS: [ROLES.ADMIN],
  WATCH_ORDERS: [ROLES.ADMIN],
  MANAGE_COOKING: [ROLES.ADMIN],
  MANAGE_WISHES: [ROLES.ADMIN],
  MANAGE_MENU: [ROLES.ADMIN],
};

function hasPermission(role, permission) {
  const allowed = PERMISSIONS[permission];
  return !!(allowed && allowed.includes(role));
}

function getRoleLabel(role) {
  return ROLE_LABELS[role] || "未知";
}

module.exports = {
  ROLES,
  ROLE_LABELS,
  PERMISSIONS,
  hasPermission,
  getRoleLabel,
};

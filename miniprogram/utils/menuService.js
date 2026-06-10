const DEFAULT_PRICE_UNIT = "😍";
const LOCAL_DISH_IMAGE_DIR = "/images/dishes/";

function normalizePriceUnit(unit) {
  const value = unit == null ? "" : String(unit).trim();
  return value || DEFAULT_PRICE_UNIT;
}

// 菜品图暂用本地：完整路径或仅文件名均可
function normalizeLocalImage(image) {
  const value = image == null ? "" : String(image).trim();
  if (!value) return "";
  if (value.startsWith("/") || value.startsWith("cloud://")) {
    return value;
  }
  return `${LOCAL_DISH_IMAGE_DIR}${value}`;
}

function mapMenuDocs(docs) {
  return docs
    .filter((doc) => doc.enabled !== false)
    .map((doc) => ({
      _id: doc._id,
      name: doc.name || "",
      price: Number(doc.price) || 0,
      unit: normalizePriceUnit(doc.unit),
      emoji: doc.emoji || "🍽",
      tag: doc.tag || "",
      image: normalizeLocalImage(doc.image),
      sort: typeof doc.sort === "number" ? doc.sort : 999,
    }))
    .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "zh-CN"));
}

async function fetchMenus() {
  const { resolveMenuImages } = require("./imageService");
  const db = wx.cloud.database();
  const res = await db.collection("menus").limit(100).get();
  const dishes = mapMenuDocs(res.data);
  return resolveMenuImages(dishes);
}

function normalizeImageForStorage(image) {
  const value = image == null ? "" : String(image).trim();
  if (!value) return "";
  if (value.startsWith(LOCAL_DISH_IMAGE_DIR)) {
    return value.slice(LOCAL_DISH_IMAGE_DIR.length);
  }
  return value;
}

function mapMenuDocAdmin(doc) {
  if (!doc) return null;

  const image = doc.image == null ? "" : String(doc.image).trim();

  return {
    _id: doc._id,
    menuId: doc._id,
    name: doc.name || "",
    price: Number(doc.price) || 0,
    unit: normalizePriceUnit(doc.unit),
    emoji: doc.emoji || "🍽",
    tag: doc.tag || "",
    image,
    imageDisplay: normalizeLocalImage(image),
    sort: typeof doc.sort === "number" ? doc.sort : 999,
    enabled: doc.enabled !== false,
  };
}

function buildMenuPayload(data) {
  return {
    name: (data.name || "").trim(),
    price: Number(data.price) || 0,
    unit: normalizePriceUnit(data.unit),
    emoji: (data.emoji || "🍽").trim() || "🍽",
    tag: (data.tag || "").trim(),
    image: normalizeImageForStorage(data.image),
    sort: Number(data.sort) || 999,
    enabled: data.enabled !== false,
  };
}

async function resolveAdminMenuDisplay(menu) {
  const { resolveImageSrc } = require("./imageService");
  const raw = menu.image;
  if (!raw) {
    return Object.assign({}, menu, { imageDisplay: "" });
  }

  const src =
    raw.startsWith("/") || raw.startsWith("cloud://")
      ? raw
      : normalizeLocalImage(raw);
  const imageDisplay = await resolveImageSrc(src);

  return Object.assign({}, menu, { imageDisplay: imageDisplay || "" });
}

async function fetchAllMenusAdmin() {
  const db = wx.cloud.database();
  const res = await db.collection("menus").limit(100).get();
  const menus = res.data
    .map(mapMenuDocAdmin)
    .filter(Boolean)
    .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "zh-CN"));

  return Promise.all(menus.map(resolveAdminMenuDisplay));
}

async function getMenuById(id) {
  if (!id) {
    throw new Error("缺少菜品 ID");
  }

  const db = wx.cloud.database();
  const res = await db.collection("menus").doc(id).get();
  const menu = mapMenuDocAdmin(res.data);
  if (!menu) {
    throw new Error("菜品不存在");
  }
  return menu;
}

async function createMenu(data) {
  const db = wx.cloud.database();
  return db.collection("menus").add({
    data: buildMenuPayload(data),
  });
}

async function updateMenu(id, data) {
  if (!id) {
    throw new Error("缺少菜品 ID");
  }

  const db = wx.cloud.database();
  try {
    return await db.collection("menus").doc(id).update({
      data: buildMenuPayload(data),
    });
  } catch (error) {
    const errMsg = error.errMsg || error.message || "";
    if (errMsg.includes("permission") || errMsg.includes("权限")) {
      const permissionError = new Error("无写权限，请在云开发控制台放开 menus 集合写权限");
      permissionError.code = "MENU_PERMISSION_DENIED";
      throw permissionError;
    }
    throw error;
  }
}

async function setMenuEnabled(id, enabled) {
  const db = wx.cloud.database();
  return db.collection("menus").doc(id).update({
    data: { enabled: !!enabled },
  });
}

module.exports = {
  DEFAULT_PRICE_UNIT,
  LOCAL_DISH_IMAGE_DIR,
  normalizePriceUnit,
  normalizeLocalImage,
  normalizeImageForStorage,
  mapMenuDocs,
  mapMenuDocAdmin,
  buildMenuPayload,
  fetchMenus,
  fetchAllMenusAdmin,
  getMenuById,
  createMenu,
  updateMenu,
  setMenuEnabled,
};

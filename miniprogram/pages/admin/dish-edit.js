const { requireAdmin } = require("../../utils/adminAuth");
const { uploadDishImage, resolveImageSrc } = require("../../utils/imageService");
const {
  DEFAULT_PRICE_UNIT,
  normalizeLocalImage,
  getMenuById,
  createMenu,
  updateMenu,
} = require("../../utils/menuService");

function createEmptyForm() {
  return {
    name: "",
    price: "",
    unit: DEFAULT_PRICE_UNIT,
    emoji: "🍽",
    tag: "",
    image: "",
    sort: "999",
    enabled: true,
  };
}

Page({
  data: {
    menuId: "",
    isEdit: false,
    form: createEmptyForm(),
    previewImage: "",
    uploadingImage: false,
    saving: false,
    pageReady: false,
  },

  onLoad(options) {
    this._pendingMenuId = options.id
      ? decodeURIComponent(options.id)
      : "";
  },

  onShow() {
    if (!requireAdmin("MANAGE_MENU")) return;
    if (this._initialized) return;
    this._initialized = true;

    const menuId = this._pendingMenuId || "";
    if (menuId) {
      this.setData({ menuId, isEdit: true, pageReady: true });
      wx.setNavigationBarTitle({ title: "编辑菜品" });
      this.loadMenu(menuId);
      return;
    }

    this.setData({ pageReady: true });
    wx.setNavigationBarTitle({ title: "添加菜品" });
    this.updatePreview("");
  },

  async loadMenu(id) {
    wx.showLoading({ title: "加载中…" });
    try {
      const menu = await getMenuById(id);
      this.setData({
        form: {
          name: menu.name,
          price: String(menu.price),
          unit: menu.unit,
          emoji: menu.emoji,
          tag: menu.tag,
          image: menu.image,
          sort: String(menu.sort),
          enabled: menu.enabled,
        },
      });
      await this.updatePreview(menu.image);
    } catch (error) {
      console.error(error);
      wx.showToast({
        title: error.message || "加载失败",
        icon: "none",
      });
      setTimeout(() => wx.navigateBack(), 600);
    } finally {
      wx.hideLoading();
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`form.${field}`]: value });
  },

  onEnabledChange(e) {
    this.setData({ "form.enabled": e.detail.value });
  },

  async updatePreview(image) {
    const raw = (image || "").trim();
    if (!raw) {
      this.setData({ previewImage: "" });
      return;
    }

    const src =
      raw.startsWith("/") || raw.startsWith("cloud://")
        ? raw
        : normalizeLocalImage(raw);
    const previewImage = await resolveImageSrc(src);
    this.setData({ previewImage: previewImage || src });
  },

  async onChooseImage() {
    if (this.data.uploadingImage || this.data.saving) return;

    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ["image"],
        sizeType: ["compressed"],
        sourceType: ["album", "camera"],
      });
      const tempFilePath = res.tempFiles[0]?.tempFilePath;
      if (!tempFilePath) return;

      this.setData({ uploadingImage: true });
      wx.showLoading({ title: "上传中…" });

      const dishName = (this.data.form.name || "dish").trim();
      const fileID = await uploadDishImage(tempFilePath, dishName);

      this.setData({ "form.image": fileID });
      await this.updatePreview(fileID);

      wx.hideLoading();
      wx.showToast({ title: "上传成功", icon: "success" });
    } catch (error) {
      wx.hideLoading();
      const errMsg = error.errMsg || "";
      if (errMsg.includes("cancel")) return;
      console.error(error);
      wx.showToast({ title: "上传失败", icon: "none" });
    } finally {
      this.setData({ uploadingImage: false });
    }
  },

  onClearImage() {
    this.setData({ "form.image": "", previewImage: "" });
  },

  refreshPrevPage() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && typeof prevPage.loadList === "function") {
      prevPage.loadList();
    }
  },

  async onSave() {
    if (this.data.saving || this.data.uploadingImage) return;

    const { form, menuId, isEdit } = this.data;
    const name = (form.name || "").trim();
    if (!name) {
      wx.showToast({ title: "请填写菜名", icon: "none" });
      return;
    }

    const payload = {
      name,
      price: form.price,
      unit: form.unit,
      emoji: form.emoji,
      tag: form.tag,
      image: form.image,
      sort: form.sort,
      enabled: form.enabled,
    };

    this.setData({ saving: true });
    wx.showLoading({ title: "保存中…" });
    try {
      if (isEdit && menuId) {
        await updateMenu(menuId, payload);
      } else {
        await createMenu(payload);
      }
      wx.hideLoading();
      wx.showToast({ title: "已保存", icon: "success" });
      this.refreshPrevPage();
      setTimeout(() => wx.navigateBack(), 500);
    } catch (error) {
      wx.hideLoading();
      console.error(error);
      wx.showToast({
        title: error.message || "保存失败",
        icon: "none",
        duration: 2500,
      });
    } finally {
      this.setData({ saving: false });
    }
  },
});

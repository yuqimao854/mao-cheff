const { requireAdmin } = require("../../utils/adminAuth");
const { fetchAllMenusAdmin, setMenuEnabled } = require("../../utils/menuService");

Page({
  data: {
    list: [],
    loading: true,
    togglingId: "",
  },

  onShow() {
    if (!requireAdmin("MANAGE_MENU")) return;
    this.loadList();
  },

  noop() {},

  async loadList() {
    this.setData({ loading: true });
    try {
      const list = await fetchAllMenusAdmin();
      this.setData({ list, loading: false });
    } catch (error) {
      console.error(error);
      this.setData({ loading: false });
      wx.showToast({ title: "加载失败", icon: "none" });
    }
  },

  onAdd() {
    wx.navigateTo({ url: "/pages/admin/dish-edit" });
  },

  onEdit(e) {
    const menuId = e.currentTarget.dataset.menuId;
    if (!menuId) {
      wx.showToast({ title: "菜品 ID 无效", icon: "none" });
      return;
    }
    wx.navigateTo({
      url: `/pages/admin/dish-edit?id=${encodeURIComponent(menuId)}`,
    });
  },

  async onToggleEnabled(e) {
    const id = e.currentTarget.dataset.menuId;
    const enabled = e.detail.value;
    if (!id || this.data.togglingId) return;

    this.setData({ togglingId: id });
    try {
      await setMenuEnabled(id, enabled);
      const list = this.data.list.map((item) => {
        if (item.menuId !== id) return item;
        return Object.assign({}, item, { enabled });
      });
      this.setData({ list });
      wx.showToast({
        title: enabled ? "已上架" : "已下架",
        icon: "none",
      });
    } catch (error) {
      console.error(error);
      wx.showToast({ title: "操作失败", icon: "none" });
      await this.loadList();
    } finally {
      this.setData({ togglingId: "" });
    }
  },
});

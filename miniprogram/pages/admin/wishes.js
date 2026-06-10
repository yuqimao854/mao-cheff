const { requireAdmin } = require("../../utils/adminAuth");
const {
  fetchWishes,
  approveWish,
  rejectWish,
  WISH_STATUS,
} = require("../../utils/wishService");

Page({
  data: {
    list: [],
    loading: true,
    processingId: "",
  },

  onShow() {
    if (!requireAdmin("MANAGE_WISHES")) return;
    this.loadList();
  },

  async loadList() {
    this.setData({ loading: true });
    try {
      const wishes = await fetchWishes();
      const list = wishes.filter((item) => item.status === WISH_STATUS.APPLYING);
      this.setData({ list, loading: false });
    } catch (error) {
      console.error(error);
      this.setData({ loading: false });
      wx.showToast({ title: "加载失败", icon: "none" });
    }
  },

  async onApprove(e) {
    await this.handleReview(e.currentTarget.dataset.id, "approve");
  },

  async onReject(e) {
    await this.handleReview(e.currentTarget.dataset.id, "reject");
  },

  async handleReview(id, action) {
    if (!id || this.data.processingId) return;

    this.setData({ processingId: id });
    try {
      if (action === "approve") {
        await approveWish(id);
        wx.showToast({ title: "已同意", icon: "success" });
      } else {
        await rejectWish(id);
        wx.showToast({ title: "已驳回", icon: "none" });
      }
      await this.loadList();
    } catch (error) {
      console.error(error);
      wx.showToast({ title: "操作失败", icon: "none" });
    } finally {
      this.setData({ processingId: "" });
    }
  },
});

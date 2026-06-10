const { mapOrders } = require("../../utils/orderHelper");
const { requireAdmin } = require("../../utils/adminAuth");

Page({
  data: {
    orders: [],
    processingId: "",
  },

  watcher: null,

  onShow() {
    if (!requireAdmin("MANAGE_COOKING")) return;
    this.loadOrders();
    this.startWatch();
  },

  onHide() {
    this.stopWatch();
  },

  onUnload() {
    this.stopWatch();
  },

  filterPending(docs) {
    return mapOrders(docs).filter((order) => order.status !== "done");
  },

  async loadOrders() {
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection("orders")
        .orderBy("createdAt", "asc")
        .limit(50)
        .get();

      this.setData({ orders: this.filterPending(res.data) });
    } catch (error) {
      console.error(error);
      wx.showToast({ title: "加载失败", icon: "none" });
    }
  },

  startWatch() {
    if (this.watcher) return;

    const db = wx.cloud.database();
    this.watcher = db
      .collection("orders")
      .orderBy("createdAt", "asc")
      .watch({
        onChange: (snapshot) => {
          this.setData({ orders: this.filterPending(snapshot.docs) });
        },
        onError: (error) => {
          console.error("watch error", error);
        },
      });
  },

  stopWatch() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  },

  async onMarkDone(e) {
    const id = e.currentTarget.dataset.id;
    if (!id || this.data.processingId) return;

    this.setData({ processingId: id });
    wx.showLoading({ title: "更新中…" });
    try {
      const db = wx.cloud.database();
      await db.collection("orders").doc(id).update({
        data: {
          status: "done",
          completedAt: db.serverDate(),
        },
      });
      wx.hideLoading();
      wx.showToast({ title: "已完成", icon: "success" });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: "操作失败", icon: "none" });
      console.error(error);
    } finally {
      this.setData({ processingId: "" });
    }
  },
});

const { mapOrders, calcTabLayoutInsets } = require("../../utils/orderHelper");

Page({
  data: {
    orders: [],
    statusBarHeight: 44,
    pagePaddingBottom: 120,
  },

  watcher: null,

  onLoad() {
    const sys = wx.getSystemInfoSync();
    const { statusBarHeight = 44, windowWidth, screenHeight, safeArea } = sys;
    this.setData({
      statusBarHeight,
      ...calcTabLayoutInsets(windowWidth, screenHeight, safeArea),
    });
  },

  onShow() {
    if (typeof this.getTabBar === "function" && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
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

  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    if (url) {
      wx.previewImage({ urls: [url], current: url });
    }
  },
});

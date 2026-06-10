Page({
  data: {
    orders: [],
  },

  watcher: null,

  onShow() {
    this.loadOrders();
    this.startWatch();
  },

  onHide() {
    this.stopWatch();
  },

  onUnload() {
    this.stopWatch();
  },

  formatTime(value) {
    if (!value) return "";

    let date = value;
    if (typeof value === "object" && value.$date) {
      date = new Date(value.$date);
    } else if (!(value instanceof Date)) {
      date = new Date(value);
    }

    const pad = (num) => (num < 10 ? `0${num}` : `${num}`);
    return `${date.getMonth() + 1}-${date.getDate()} ${pad(date.getHours())}:${pad(
      date.getMinutes()
    )}:${pad(date.getSeconds())}`;
  },

  mapOrders(docs) {
    return docs.map((doc) => ({
      ...doc,
      timeText: this.formatTime(doc.createdAt),
    }));
  },

  async loadOrders() {
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection("orders")
        .orderBy("createdAt", "desc")
        .limit(20)
        .get();

      this.setData({ orders: this.mapOrders(res.data) });
    } catch (error) {
      console.error(error);
      wx.showToast({ title: "加载订单失败", icon: "none" });
    }
  },

  startWatch() {
    if (this.watcher) return;

    const db = wx.cloud.database();
    this.watcher = db
      .collection("orders")
      .orderBy("createdAt", "desc")
      .watch({
        onChange: (snapshot) => {
          this.setData({ orders: this.mapOrders(snapshot.docs) });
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
});

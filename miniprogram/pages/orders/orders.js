const {
  mapOrders,
  calcTabLayoutInsets,
  uploadFeedbackImage,
} = require("../../utils/orderHelper");

Page({
  data: {
    orders: [],
    statusBarHeight: 44,
    pagePaddingBottom: 120,
    showReview: false,
    reviewOrderId: "",
    reviewDishIndex: 0,
    reviewDishName: "",
    reviewComment: "",
    reviewImage: "",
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
      this.getTabBar().setData({ selected: 1 });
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

  async loadOrders() {
    try {
      const db = wx.cloud.database();
      const res = await db
        .collection("orders")
        .orderBy("createdAt", "desc")
        .limit(50)
        .get();

      this.setData({ orders: mapOrders(res.data) });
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
          this.setData({ orders: mapOrders(snapshot.docs) });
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

  onOpenReview(e) {
    const { orderId, dishIndex, dishName } = e.currentTarget.dataset;
    const order = this.data.orders.find((item) => item._id === orderId);
    if (!order || order.status !== "done") {
      wx.showToast({ title: "完成后才能评价", icon: "none" });
      return;
    }

    const dish = order.items[dishIndex];
    this.setData({
      showReview: true,
      reviewOrderId: orderId,
      reviewDishIndex: dishIndex,
      reviewDishName: dishName,
      reviewComment: dish?.comment || "",
      reviewImage: dish?.feedbackImage || "",
    });
  },

  onCloseReview() {
    this.setData({ showReview: false });
  },

  onReviewInput(e) {
    this.setData({ reviewComment: e.detail.value });
  },

  onChooseReviewImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const path = res.tempFiles[0]?.tempFilePath;
        if (path) {
          this.setData({ reviewImage: path });
        }
      },
    });
  },

  onRemoveReviewImage() {
    this.setData({ reviewImage: "" });
  },

  async onSaveReview() {
    const { reviewOrderId, reviewDishIndex, reviewComment, reviewImage } = this.data;
    const comment = (reviewComment || "").trim();

    if (!comment && !reviewImage) {
      wx.showToast({ title: "写点文字或传张图吧", icon: "none" });
      return;
    }

    const order = this.data.orders.find((item) => item._id === reviewOrderId);
    if (!order) return;

    wx.showLoading({ title: "保存中…" });
    try {
      const items = order.items.map((item, index) => {
        if (index !== reviewDishIndex) return { ...item };
        return {
          ...item,
          comment: comment || undefined,
          feedbackImage: reviewImage || undefined,
        };
      });

      const dish = items[reviewDishIndex];
      if (dish.feedbackImage && !dish.feedbackImage.startsWith("cloud://")) {
        dish.feedbackImage = await uploadFeedbackImage(dish.feedbackImage);
      }
      if (!comment) delete dish.comment;
      if (!dish.feedbackImage) delete dish.feedbackImage;

      const db = wx.cloud.database();
      await db.collection("orders").doc(reviewOrderId).update({
        data: { items },
      });

      this.setData({ showReview: false });
      wx.hideLoading();
      wx.showToast({ title: "评价已保存", icon: "success" });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: "保存失败", icon: "none" });
      console.error(error);
    }
  },

  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    if (url) {
      wx.previewImage({ urls: [url], current: url });
    }
  },
});

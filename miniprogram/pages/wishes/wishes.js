const { calcTabLayoutInsets } = require("../../utils/orderHelper");
const {
  mapWishes,
  groupWishes,
  fetchWishes,
  addWish,
  removeWish,
} = require("../../utils/wishService");

Page({
  data: {
    activeTab: "applying",
    applyingList: [],
    approvedList: [],
    rejectedList: [],
    currentList: [],
    inputValue: "",
    statusBarHeight: 44,
    pagePaddingBottom: 120,
    submitting: false,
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
    this.loadWishes();
    this.startWatch();
  },

  onHide() {
    this.stopWatch();
  },

  onUnload() {
    this.stopWatch();
  },

  applyWishData(wishes) {
    const groups = groupWishes(wishes);
    const currentList = groups[`${this.data.activeTab}List`] || [];

    this.setData({
      ...groups,
      currentList,
    });
  },

  async loadWishes() {
    try {
      const wishes = await fetchWishes();
      this.applyWishData(wishes);
    } catch (error) {
      console.error(error);
      wx.showToast({ title: "加载失败", icon: "none" });
    }
  },

  startWatch() {
    if (this.watcher) return;

    const db = wx.cloud.database();
    this.watcher = db
      .collection("wishes")
      .orderBy("createdAt", "desc")
      .watch({
        onChange: (snapshot) => {
          this.applyWishData(mapWishes(snapshot.docs));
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

  onSwitchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (!tab || tab === this.data.activeTab) return;

    this.setData({
      activeTab: tab,
      currentList: this.data[`${tab}List`] || [],
    });
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  async onAdd() {
    const name = (this.data.inputValue || "").trim();
    if (!name) {
      wx.showToast({ title: "先写下想吃的菜", icon: "none" });
      return;
    }
    if (this.data.submitting) return;

    this.setData({ submitting: true });
    wx.showLoading({ title: "添加中…" });
    try {
      await addWish(name);
      this.setData({ inputValue: "", activeTab: "applying" });
      wx.hideLoading();
      wx.showToast({ title: "已提交申请", icon: "success" });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: "添加失败", icon: "none" });
      console.error(error);
    } finally {
      this.setData({ submitting: false });
    }
  },

  async onDelete(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;

    const wish = this.data.currentList.find((item) => item._id === id);
    if (wish && !wish.canDelete) {
      wx.showToast({ title: "已处理，不能取消", icon: "none" });
      return;
    }

    const res = await wx.showModal({
      title: "移除心愿",
      content: "确定不想吃这道了吗？",
      confirmColor: "#d4622a",
    });
    if (!res.confirm) return;

    wx.showLoading({ title: "移除中…" });
    try {
      await removeWish(id);
      wx.hideLoading();
      wx.showToast({ title: "已移除", icon: "success" });
    } catch (error) {
      wx.hideLoading();
      const title = error.code === "WISH_LOCKED" ? "已处理，不能取消" : "操作失败";
      wx.showToast({ title, icon: "none" });
      console.error(error);
    }
  },
});

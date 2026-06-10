const { requireAdmin, clearAdminSession } = require("../../utils/adminAuth");

Page({
  onShow() {
    if (!requireAdmin("MANAGE_COOKING")) return;
  },

  onGoWishes() {
    wx.navigateTo({ url: "/pages/admin/wishes" });
  },

  onGoDishes() {
    wx.navigateTo({ url: "/pages/admin/dishes" });
  },

  onGoCooking() {
    wx.navigateTo({ url: "/pages/admin/kitchen" });
  },

  onLogout() {
    wx.showModal({
      title: "退出管理",
      content: "退出后需重新验证口令",
      confirmColor: "#d4622a",
      success: (res) => {
        if (!res.confirm) return;
        clearAdminSession();
        wx.navigateBack({
          fail: () => {
            wx.switchTab({ url: "/pages/menu/menu" });
          },
        });
      },
    });
  },
});

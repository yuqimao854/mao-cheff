const {
  isLoggedIn,
  getSession,
  loginAsGuest,
  clearSession,
  getRoleLabel,
} = require("../../utils/auth");

Page({
  data: {
    loggedIn: false,
    session: null,
    roleLabel: "",
  },

  onShow() {
    this.refreshState();
  },

  refreshState() {
    const loggedIn = isLoggedIn();
    const session = getSession();
    this.setData({
      loggedIn,
      session,
      roleLabel: session ? getRoleLabel(session.role) : "",
    });
  },

  onUserLogin() {
    wx.navigateTo({ url: "/pages/auth/auth" });
  },

  onGuestLogin() {
    loginAsGuest();
    wx.showToast({ title: "游客登录成功", icon: "success" });
    setTimeout(() => {
      wx.reLaunch({ url: "/pages/menu/menu" });
    }, 400);
  },

  onContinue() {
    wx.reLaunch({ url: "/pages/menu/menu" });
  },

  onSwitchAccount() {
    clearSession();
    this.refreshState();
    wx.showToast({ title: "已退出", icon: "none" });
  },
});

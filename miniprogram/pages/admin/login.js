const { loginAsAdmin, isAdminLoggedIn } = require("../../utils/adminAuth");
const { ADMIN_PASSCODE } = require("../../utils/adminConfig");

Page({
  data: {
    passcode: "",
    submitting: false,
  },

  onLoad() {
    if (isAdminLoggedIn()) {
      wx.redirectTo({ url: "/pages/admin/index" });
    }
  },

  onInput(e) {
    this.setData({ passcode: e.detail.value });
  },

  onSubmit() {
    if (this.data.submitting) return;

    const passcode = (this.data.passcode || "").trim();
    if (!passcode) {
      wx.showToast({ title: "请输入口令", icon: "none" });
      return;
    }

    if (passcode !== ADMIN_PASSCODE) {
      wx.showToast({ title: "口令不正确", icon: "none" });
      return;
    }

    this.setData({ submitting: true });
    loginAsAdmin();
    wx.redirectTo({
      url: "/pages/admin/index",
      complete: () => {
        this.setData({ submitting: false });
      },
    });
  },
});

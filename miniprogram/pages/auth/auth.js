const { loginAsUser } = require('../../utils/auth');

Page({
  data: {
    avatarUrl: '',
    nickName: '',
    submitting: false,
    quickFilling: false,
    statusBarHeight: 44,
  },

  onLoad() {
    const { statusBarHeight = 44 } = wx.getSystemInfoSync();
    this.setData({ statusBarHeight });
  },

  onQuickFill() {
    if (this.data.quickFilling) return;

    this.setData({ quickFilling: true });
    wx.getUserProfile({
      desc: '用于展示点菜人昵称和头像',
      success: (res) => {
        const { nickName, avatarUrl } = res.userInfo;
        this.setData({
          nickName: nickName || '',
          avatarUrl: avatarUrl || '',
        });
        if (!nickName || nickName === '微信用户') {
          wx.showToast({ title: '昵称受限，请手动修改', icon: 'none' });
        } else {
          wx.showToast({ title: '已快速填写', icon: 'success' });
        }
      },
      fail: () => {
        wx.showToast({ title: '已取消授权', icon: 'none' });
      },
      complete: () => {
        this.setData({ quickFilling: false });
      },
    });
  },

  onChooseAvatar(e) {
    this.setData({ avatarUrl: e.detail.avatarUrl });
  },

  onNickNameInput(e) {
    this.setData({ nickName: e.detail.value });
  },

  onNickNameBlur(e) {
    this.setData({ nickName: e.detail.value });
  },

  async uploadAvatar(tempPath) {
    if (!tempPath || tempPath.startsWith('cloud://')) {
      return tempPath || '';
    }

    const ext = tempPath.match(/\.(\w+)$/)?.[1] || 'png';
    const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const res = await wx.cloud.uploadFile({
      cloudPath,
      filePath: tempPath,
    });
    return res.fileID;
  },

  async onConfirm() {
    const nickName = (this.data.nickName || '').trim();
    if (!nickName) {
      wx.showToast({ title: '请填写昵称', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    wx.showLoading({ title: '登录中' });

    try {
      let avatarUrl = '';
      try {
        avatarUrl = await this.uploadAvatar(this.data.avatarUrl);
      } catch (uploadError) {
        console.warn('avatar upload failed', uploadError);
      }

      loginAsUser({ nickName, avatarUrl });
      wx.hideLoading();
      wx.showToast({ title: '登录成功', icon: 'success' });

      setTimeout(() => {
        wx.reLaunch({ url: '/pages/menu/menu' });
      }, 400);
    } catch (error) {
      console.error(error);
      wx.hideLoading();
      wx.showToast({ title: '登录失败，请重试', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },

  onBack() {
    wx.navigateBack();
  },
});

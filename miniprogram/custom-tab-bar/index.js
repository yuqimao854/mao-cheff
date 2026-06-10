Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/menu/menu",
        text: "菜单",
        icon: "🍽",
      },
      {
        pagePath: "/pages/wishes/wishes",
        text: "心愿单",
        icon: "💝",
      },
      {
        pagePath: "/pages/cooking/cooking",
        text: "制作中",
        icon: "🍳",
      },
      {
        pagePath: "/pages/reviews/reviews",
        text: "评价中心",
        icon: "💬",
      },
    ],
  },

  methods: {
    onSwitchTab(e) {
      const index = e.currentTarget.dataset.index;
      const item = this.data.list[index];
      if (this.data.selected === index) return;

      wx.switchTab({ url: item.pagePath });
    },
  },
});

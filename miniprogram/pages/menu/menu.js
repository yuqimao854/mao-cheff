const { calcMenuLayoutInsets } = require('../../utils/orderHelper');
const { fetchMenus } = require('../../utils/menuService');
const { isAdminLoggedIn } = require('../../utils/adminAuth');
const {
  ADMIN_ENTRY_TAP_COUNT,
  ADMIN_ENTRY_TAP_WINDOW_MS,
} = require('../../utils/adminConfig');

Page({
  data: {
    dishes: [],
    menuLoading: true,
    menuError: '',
    cart: {},
    cartCount: 0,
    total: 0,
    totalUnit: '',
    statusBarHeight: 44,
    footerBottom: 100,
    pagePaddingBottom: 320,
    heroExpanded: false,
    heroHeight: 180,
    fullImgHeight: 360,
    imageOffsetY: 0,
  },

  calcImageOffset(fullImgHeight, viewHeight) {
    return -Math.round((fullImgHeight - viewHeight) / 2);
  },

  initHeroMetrics(windowWidth, imgWidth, imgHeight) {
    const fullImgHeight = Math.round((windowWidth / imgWidth) * imgHeight);
    const collapsedHeight = Math.round((360 * windowWidth) / 750);
    const expandedHeight = Math.min(
      fullImgHeight,
      Math.round(collapsedHeight * 1.65),
    );

    this.heroCollapsedHeight = collapsedHeight;
    this.heroExpandedHeight = expandedHeight;
    this.fullImgHeight = fullImgHeight;
    this.imageOffsetYCollapsed = this.calcImageOffset(
      fullImgHeight,
      collapsedHeight,
    );
    this.imageOffsetYExpanded = this.calcImageOffset(
      fullImgHeight,
      expandedHeight,
    );

    this.setData({
      fullImgHeight,
      heroHeight: collapsedHeight,
      imageOffsetY: this.imageOffsetYCollapsed,
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.loadMenus();
  },

  onLoad() {
    const sys = wx.getSystemInfoSync();
    const { statusBarHeight = 44, windowWidth, screenHeight, safeArea } = sys;
    this.setData({
      statusBarHeight,
      ...calcMenuLayoutInsets(windowWidth, screenHeight, safeArea),
    });

    wx.getImageInfo({
      src: '/images/brand/logo.jpg',
      success: (res) => {
        this.initHeroMetrics(windowWidth, res.width, res.height);
      },
      fail: () => {
        const collapsedHeight = Math.round((360 * windowWidth) / 750);
        const fullImgHeight = collapsedHeight * 2;
        this.heroCollapsedHeight = collapsedHeight;
        this.fullImgHeight = fullImgHeight;
        this.heroExpandedHeight = Math.round(collapsedHeight * 1.65);
        this.imageOffsetYCollapsed = this.calcImageOffset(
          fullImgHeight,
          collapsedHeight,
        );
        this.imageOffsetYExpanded = this.calcImageOffset(
          fullImgHeight,
          this.heroExpandedHeight,
        );
        this.setData({
          fullImgHeight,
          heroHeight: collapsedHeight,
          imageOffsetY: this.imageOffsetYCollapsed,
        });
      },
    });
  },

  async loadMenus() {
    this.setData({ menuLoading: true, menuError: '' });

    try {
      const dishes = await fetchMenus();
      this.setData({ dishes, menuLoading: false });
      this.updateCart(this.data.cart);
    } catch (error) {
      console.error(error);
      this.setData({
        menuLoading: false,
        menuError: '菜单加载失败，请检查云数据库 menus 集合',
      });
    }
  },

  onBrandTap() {
    const now = Date.now();
    if (
      !this._adminTapAt ||
      now - this._adminTapAt > ADMIN_ENTRY_TAP_WINDOW_MS
    ) {
      this._adminTapCount = 0;
    }
    this._adminTapAt = now;
    this._adminTapCount = (this._adminTapCount || 0) + 1;
    if (this._adminTapCount < ADMIN_ENTRY_TAP_COUNT) return;

    this._adminTapCount = 0;
    this._adminTapAt = 0;

    const url = isAdminLoggedIn()
      ? '/pages/admin/index'
      : '/pages/admin/login';
    wx.navigateTo({ url });
  },

  onToggleHero() {
    if (this.heroAnimating) return;

    const heroExpanded = !this.data.heroExpanded;
    this.heroAnimating = true;
    this.setData({
      heroExpanded,
      heroHeight: heroExpanded
        ? this.heroExpandedHeight
        : this.heroCollapsedHeight,
      imageOffsetY: heroExpanded
        ? this.imageOffsetYExpanded
        : this.imageOffsetYCollapsed,
    });

    setTimeout(() => {
      this.heroAnimating = false;
    }, 420);
  },

  updateCart(cart) {
    let cartCount = 0;
    let total = 0;
    const units = new Set();
    const dishMap = {};

    this.data.dishes.forEach((dish) => {
      dishMap[dish._id] = dish;
    });

    Object.keys(cart).forEach((id) => {
      const quantity = cart[id] || 0;
      const dish = dishMap[id];
      if (!dish || quantity <= 0) return;
      cartCount += quantity;
      total += quantity * dish.price;
      units.add(dish.unit);
    });

    const totalUnit = units.size === 1 ? [...units][0] : '';

    this.setData({ cart, cartCount, total, totalUnit });
  },

  getCartItems() {
    const dishMap = {};
    this.data.dishes.forEach((dish) => {
      dishMap[dish._id] = dish;
    });

    return Object.keys(this.data.cart)
      .map((id) => {
        const dish = dishMap[id];
        const quantity = this.data.cart[id];
        if (!dish || quantity <= 0) return null;
        return {
          dishId: dish._id,
          name: dish.name,
          price: dish.price,
          unit: dish.unit,
          quantity,
        };
      })
      .filter(Boolean);
  },

  onAdd(e) {
    const id = e.currentTarget.dataset.id;
    const cart = { ...this.data.cart };
    cart[id] = (cart[id] || 0) + 1;
    this.updateCart(cart);
  },

  onMinus(e) {
    const id = e.currentTarget.dataset.id;
    const cart = { ...this.data.cart };
    if (!cart[id]) return;

    cart[id] -= 1;
    if (cart[id] <= 0) {
      delete cart[id];
    }
    this.updateCart(cart);
  },

  async onSubmit() {
    const items = this.getCartItems();
    if (items.length === 0) {
      wx.showToast({ title: '先选几道菜吧', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '告诉毛毛中…' });
    try {
      const orderItems = items.map((item) => ({
        menuId: item.dishId,
        name: item.name,
        price: item.price,
        unit: item.unit,
        quantity: item.quantity,
      }));

      const db = wx.cloud.database();
      await db.collection('orders').add({
        data: {
          items: orderItems,
          total: this.data.total,
          totalUnit: this.data.totalUnit,
          status: 'pending',
          createdAt: db.serverDate(),
        },
      });

      this.setData({ cart: {}, cartCount: 0, total: 0, totalUnit: '' });
      wx.hideLoading();
      wx.showToast({ title: '下单成功啦～', icon: 'success' });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: '提交失败', icon: 'none' });
      console.error(error);
    }
  },
});

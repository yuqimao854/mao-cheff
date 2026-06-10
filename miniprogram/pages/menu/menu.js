const dishes = [
  { id: 1, name: "宫保鸡丁", price: 38 },
  { id: 2, name: "鱼香肉丝", price: 32 },
  { id: 3, name: "番茄炒蛋", price: 22 },
  { id: 4, name: "清炒时蔬", price: 18 },
  { id: 5, name: "米饭", price: 3 },
  { id: 6, name: "可乐", price: 5 },
];

Page({
  data: {
    dishes,
    cart: {},
    cartCount: 0,
    total: 0,
  },

  updateCart(cart) {
    let cartCount = 0;
    let total = 0;

    dishes.forEach((dish) => {
      const quantity = cart[dish.id] || 0;
      cartCount += quantity;
      total += quantity * dish.price;
    });

    this.setData({ cart, cartCount, total });
  },

  getCartItems() {
    return dishes
      .filter((dish) => (this.data.cart[dish.id] || 0) > 0)
      .map((dish) => ({
        name: dish.name,
        price: dish.price,
        quantity: this.data.cart[dish.id],
      }));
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
      wx.showToast({ title: "请先点菜", icon: "none" });
      return;
    }

    wx.showLoading({ title: "提交中" });
    try {
      const db = wx.cloud.database();
      await db.collection("orders").add({
        data: {
          items,
          total: this.data.total,
          status: "pending",
          createdAt: db.serverDate(),
        },
      });

      this.updateCart({});
      wx.hideLoading();
      wx.showToast({ title: "下单成功" });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: "提交失败", icon: "none" });
      console.error(error);
    }
  },
});

function formatTime(value) {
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
}

const { normalizePriceUnit } = require("./menuService");

function normalizeStatus(status) {
  return status === "done" ? "done" : "pending";
}

function normalizeOrderItems(items) {
  return (items || []).map((item) => ({
    ...item,
    unit: normalizePriceUnit(item.unit),
  }));
}

function inferTotalUnit(items) {
  const units = new Set(normalizeOrderItems(items).map((item) => item.unit));
  return units.size === 1 ? [...units][0] : "";
}

function mapOrders(docs) {
  return docs.map((doc) => {
    const items = normalizeOrderItems(doc.items);
    const totalUnit =
      doc.totalUnit != null && String(doc.totalUnit).trim()
        ? normalizePriceUnit(doc.totalUnit)
        : inferTotalUnit(items);

    return {
      ...doc,
      items,
      totalUnit,
      status: normalizeStatus(doc.status),
      timeText: formatTime(doc.createdAt),
    };
  });
}

function extractReviews(orders) {
  return extractReviewableDishes(orders).filter((item) => item.hasReview);
}

function normalizeRating(rating) {
  const value = Number(rating);
  if (!value || value < 1) return 0;
  return Math.min(5, Math.round(value));
}

function buildStarStates(rating) {
  const score = normalizeRating(rating);
  return [1, 2, 3, 4, 5].map((value) => ({
    value,
    active: value <= score,
  }));
}

function extractReviewableDishes(orders) {
  const dishes = [];

  orders.forEach((order) => {
    if (order.status !== "done") return;

    const timeText = formatTime(order.completedAt || order.createdAt);
    (order.items || []).forEach((item, dishIndex) => {
      const rating = normalizeRating(item.rating);
      dishes.push({
        id: `${order._id}-${dishIndex}`,
        orderId: order._id,
        dishIndex,
        dishName: item.name,
        quantity: item.quantity,
        rating,
        stars: buildStarStates(rating),
        comment: item.comment || "",
        feedbackImage: item.feedbackImage || "",
        hasReview: !!(rating || item.comment || item.feedbackImage),
        timeText,
      });
    });
  });

  return dishes;
}

function calcTabLayoutInsets(windowWidth, screenHeight, safeArea) {
  const rpxToPx = (rpx) => Math.round((rpx * windowWidth) / 750);
  const safeBottom = screenHeight - (safeArea?.bottom ?? screenHeight);
  const tabBarPx = rpxToPx(112);
  const gapPx = rpxToPx(12);

  return {
    pagePaddingBottom: tabBarPx + safeBottom + gapPx,
  };
}

function calcMenuLayoutInsets(windowWidth, screenHeight, safeArea) {
  const rpxToPx = (rpx) => Math.round((rpx * windowWidth) / 750);
  const safeBottom = screenHeight - (safeArea?.bottom ?? screenHeight);
  const tabBarPx = rpxToPx(112);
  const gapPx = rpxToPx(12);

  return {
    footerBottom: tabBarPx + safeBottom + gapPx,
    pagePaddingBottom: rpxToPx(220) + tabBarPx + safeBottom + gapPx,
  };
}

async function uploadFeedbackImage(tempPath) {
  if (!tempPath || tempPath.startsWith("cloud://")) {
    return tempPath || "";
  }

  const ext = tempPath.match(/\.(\w+)$/)?.[1] || "jpg";
  const cloudPath = `feedback/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const res = await wx.cloud.uploadFile({
    cloudPath,
    filePath: tempPath,
  });
  return res.fileID;
}

module.exports = {
  formatTime,
  mapOrders,
  extractReviews,
  extractReviewableDishes,
  normalizeRating,
  buildStarStates,
  calcTabLayoutInsets,
  calcMenuLayoutInsets,
  uploadFeedbackImage,
};

const { formatTime } = require("./orderHelper");

const WISH_STATUS = {
  APPLYING: "applying",
  APPROVED: "approved",
  REJECTED: "rejected",
};

const WISH_STATUS_TEXT = {
  [WISH_STATUS.APPLYING]: "申请中",
  [WISH_STATUS.APPROVED]: "已同意",
  [WISH_STATUS.REJECTED]: "已驳回",
};

function normalizeWishStatus(status) {
  if (status === WISH_STATUS.APPROVED) return WISH_STATUS.APPROVED;
  if (status === WISH_STATUS.REJECTED) return WISH_STATUS.REJECTED;
  return WISH_STATUS.APPLYING;
}

function buildTimeLines(doc, status) {
  const lines = [];

  const createdAtText = formatTime(doc.createdAt);
  const appliedAtText = formatTime(doc.appliedAt || doc.createdAt);
  const approvedAtText = formatTime(doc.approvedAt);
  const rejectedAtText = formatTime(doc.rejectedAt);

  if (appliedAtText) {
    lines.push({ label: "申请", text: appliedAtText });
  }
  if (status === WISH_STATUS.APPROVED && approvedAtText) {
    lines.push({ label: "同意", text: approvedAtText });
  }
  if (status === WISH_STATUS.REJECTED && rejectedAtText) {
    lines.push({ label: "驳回", text: rejectedAtText });
  }

  return lines;
}

function mapWish(doc) {
  const status = normalizeWishStatus(doc.status);

  return {
    ...doc,
    status,
    statusText: WISH_STATUS_TEXT[status],
    canDelete: status === WISH_STATUS.APPLYING,
    canReview: status === WISH_STATUS.APPLYING,
    createdAtText: formatTime(doc.createdAt),
    appliedAtText: formatTime(doc.appliedAt || doc.createdAt),
    approvedAtText: formatTime(doc.approvedAt),
    rejectedAtText: formatTime(doc.rejectedAt),
    timeLines: buildTimeLines(doc, status),
  };
}

function mapWishes(docs) {
  return docs.map(mapWish);
}

function groupWishes(wishes) {
  return {
    applyingList: wishes.filter((item) => item.status === WISH_STATUS.APPLYING),
    approvedList: wishes.filter((item) => item.status === WISH_STATUS.APPROVED),
    rejectedList: wishes.filter((item) => item.status === WISH_STATUS.REJECTED),
  };
}

async function fetchWishes() {
  const db = wx.cloud.database();
  const res = await db
    .collection("wishes")
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();
  return mapWishes(res.data);
}

async function addWish(name) {
  const db = wx.cloud.database();
  const now = db.serverDate();

  return db.collection("wishes").add({
    data: {
      name,
      status: WISH_STATUS.APPLYING,
      createdAt: now,
      appliedAt: now,
    },
  });
}

async function approveWish(id) {
  const db = wx.cloud.database();
  const doc = await db.collection("wishes").doc(id).get();
  const status = normalizeWishStatus(doc.data?.status);

  if (status !== WISH_STATUS.APPLYING) {
    return;
  }

  return db.collection("wishes").doc(id).update({
    data: {
      status: WISH_STATUS.APPROVED,
      approvedAt: db.serverDate(),
    },
  });
}

async function rejectWish(id) {
  const db = wx.cloud.database();
  const doc = await db.collection("wishes").doc(id).get();
  const status = normalizeWishStatus(doc.data?.status);

  if (status !== WISH_STATUS.APPLYING) {
    return;
  }

  return db.collection("wishes").doc(id).update({
    data: {
      status: WISH_STATUS.REJECTED,
      rejectedAt: db.serverDate(),
    },
  });
}

async function removeWish(id) {
  const db = wx.cloud.database();
  const doc = await db.collection("wishes").doc(id).get();
  const status = normalizeWishStatus(doc.data?.status);

  if (status !== WISH_STATUS.APPLYING) {
    const error = new Error("已处理的心愿不能取消");
    error.code = "WISH_LOCKED";
    throw error;
  }

  return db.collection("wishes").doc(id).remove();
}

module.exports = {
  WISH_STATUS,
  WISH_STATUS_TEXT,
  normalizeWishStatus,
  mapWish,
  mapWishes,
  groupWishes,
  fetchWishes,
  addWish,
  approveWish,
  rejectWish,
  removeWish,
};

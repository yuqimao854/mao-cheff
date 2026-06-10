function isCloudFileId(src) {
  return typeof src === "string" && src.startsWith("cloud://");
}

/**
 * 将 menus 里的 cloud:// fileID 转成可展示的临时 HTTPS 链接
 * 本地路径（/images/...）原样返回
 */
async function resolveImageSrc(src) {
  if (!src || !isCloudFileId(src)) {
    return src || "";
  }

  try {
    const res = await wx.cloud.getTempFileURL({ fileList: [src] });
    const file = res.fileList?.[0];
    if (file?.status === 0 && file.tempFileURL) {
      return file.tempFileURL;
    }
  } catch (error) {
    console.error("resolveImageSrc error", error);
  }

  return src;
}

async function resolveMenuImages(dishes) {
  const cloudIds = dishes.map((d) => d.image).filter(isCloudFileId);
  if (cloudIds.length === 0) {
    return dishes;
  }

  try {
    const res = await wx.cloud.getTempFileURL({ fileList: cloudIds });
    const urlMap = {};
    (res.fileList || []).forEach((file) => {
      if (file.status === 0 && file.tempFileURL) {
        urlMap[file.fileID] = file.tempFileURL;
      }
    });

    return dishes.map((dish) => ({
      ...dish,
      imageFileId: isCloudFileId(dish.image) ? dish.image : "",
      image: isCloudFileId(dish.image) ? urlMap[dish.image] || dish.image : dish.image,
    }));
  } catch (error) {
    console.error("resolveMenuImages error", error);
    return dishes;
  }
}

/**
 * 管理员上传菜品图：选图 → 云存储 → 返回 fileID（写入 menus.image）
 */
async function uploadDishImage(tempFilePath, dishName = "dish") {
  const ext = tempFilePath.match(/\.(\w+)$/)?.[1] || "jpg";
  const safeName = String(dishName).replace(/[^\w\u4e00-\u9fa5-]/g, "");
  const cloudPath = `dishes/${Date.now()}-${safeName}.${ext}`;

  const res = await wx.cloud.uploadFile({
    cloudPath,
    filePath: tempFilePath,
  });

  return res.fileID;
}

module.exports = {
  isCloudFileId,
  resolveImageSrc,
  resolveMenuImages,
  uploadDishImage,
};

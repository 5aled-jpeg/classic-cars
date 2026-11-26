const imageCache = new Map();

/**
 * Preloads all images from data-image attributes and img elements within a container.
 *
 * @param {string} containerSelector
 * @returns {Promise<void>}
 */
const preloadImages = (containerSelector) => {
  return new Promise((resolve) => {
    const container = document.querySelector(containerSelector);

    if (!container) {
      resolve();
      return;
    }

    const imagesToLoad = new Set();

    container.querySelectorAll("[data-image]").forEach((el) => {
      const imgSrc = el.dataset.image;
      if (imgSrc) imagesToLoad.add(imgSrc);
    });

    container.querySelectorAll("img").forEach((img) => {
      const imgSrc = img.getAttribute("src");
      if (imgSrc) imagesToLoad.add(imgSrc);
    });

    if (imagesToLoad.size === 0) {
      resolve();
      return;
    }

    let loaded = 0;
    const total = imagesToLoad.size;

    imagesToLoad.forEach((src) => {
      if (imageCache.has(src)) {
        loaded++;
        if (loaded === total) resolve();
        return;
      }

      const img = new Image();

      img.onload = () => {
        imageCache.set(src, img);
        loaded++;
        if (loaded === total) resolve();
      };

      img.onerror = () => {
        loaded++;
        if (loaded === total) resolve();
      };

      img.src = src;
    });
  });
};

export { preloadImages };

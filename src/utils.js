const imageCache = new Map();

/**
 * Preloads all images from data-image attributes, img elements within a container,
 * and any extra image URLs (such as per-car detail galleries).
 *
 * @param {string} containerSelector
 * @param {string[]} extraUrls
 * @returns {Promise<void>}
 */
const preloadImages = (containerSelector, extraUrls = []) => {
  return new Promise((resolve) => {
    const container = document.querySelector(containerSelector);
    const imagesToLoad = new Set(extraUrls.filter(Boolean));

    if (container) {
      container.querySelectorAll("[data-image]").forEach((el) => {
        const imgSrc = el.dataset.image;
        if (imgSrc) imagesToLoad.add(imgSrc);
      });

      container.querySelectorAll("img").forEach((img) => {
        const imgSrc = img.getAttribute("src");
        if (imgSrc) imagesToLoad.add(imgSrc);
      });
    }

    if (imagesToLoad.size === 0) {
      resolve();
      return;
    }

    let loaded = 0;
    const total = imagesToLoad.size;

    const doneOne = () => {
      loaded++;
      if (loaded === total) resolve();
    };

    imagesToLoad.forEach((src) => {
      if (imageCache.has(src)) {
        doneOne();
        return;
      }

      const img = new Image();

      img.onload = () => {
        imageCache.set(src, img);
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(doneOne);
        } else {
          doneOne();
        }
      };

      img.onerror = doneOne;
      img.src = src;
    });
  });
};

export { preloadImages };

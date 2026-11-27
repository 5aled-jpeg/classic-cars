const imageCache = new Map();
const inFlight = new Map();

/**
 * Preloads and decodes an array of image URLs once, deduplicating across calls.
 *
 * @param {string[]} urls
 * @returns {Promise<void>}
 */
export function preloadUrls(urls = []) {
  const unique = [...new Set(urls.filter(Boolean))];
  if (unique.length === 0) return Promise.resolve();

  const tasks = unique.map((src) => {
    if (imageCache.has(src)) return Promise.resolve();
    if (inFlight.has(src)) return inFlight.get(src);

    const promise = new Promise((resolve) => {
      const img = new Image();

      const finish = () => {
        inFlight.delete(src);
        resolve();
      };

      img.onload = () => {
        imageCache.set(src, img);
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(finish);
        } else {
          finish();
        }
      };

      img.onerror = finish;
      img.src = src;
    });

    inFlight.set(src, promise);
    return promise;
  });

  return Promise.all(tasks).then(() => {});
}

/**
 * Preloads images from data-image attributes, img elements within a container,
 * and optional extra image URLs.
 *
 * @param {string} containerSelector
 * @param {string[]} extraUrls
 * @returns {Promise<void>}
 */
export function preloadImages(containerSelector, extraUrls = []) {
  const container = document.querySelector(containerSelector);
  const urls = [...extraUrls];

  if (container) {
    container.querySelectorAll("[data-image]").forEach((el) => {
      if (el.dataset.image) urls.push(el.dataset.image);
    });

    container.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src");
      if (src) urls.push(src);
    });
  }

  return preloadUrls(urls);
}

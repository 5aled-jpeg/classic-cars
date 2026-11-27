import gsap from "gsap";
import { ScrollSmoother, ScrollTrigger } from "gsap/all";
import { CARS } from "./data/cars.js";
import { DualWaveAnimation } from "./dual-wave/DualWaveAnimation.js";
import Transition from "./transition/Transition.js";
import { preloadImages } from "./utils.js";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

function renderCarShowcase() {
  const leftColumn = document.querySelector(".wave-column-left");
  const rightColumn = document.querySelector(".wave-column-right");
  const thumbnailWrapper = document.querySelector(".image-thumbnail-wrapper");
  const thumbnailImg = thumbnailWrapper?.querySelector(".image-thumbnail");
  const groupList = document.querySelector(".content__group-list");

  if (!leftColumn || !rightColumn || !thumbnailImg || !groupList) return;

  const leftFrag = document.createDocumentFragment();
  const rightFrag = document.createDocumentFragment();
  const groupFrag = document.createDocumentFragment();

  CARS.forEach((car, index) => {
    const brandEl = document.createElement("div");
    brandEl.className = "animated-text";
    brandEl.dataset.image = car.image;
    brandEl.dataset.title = car.title;
    brandEl.dataset.index = String(index);
    brandEl.textContent = car.brand;
    leftFrag.appendChild(brandEl);

    const modelEl = document.createElement("div");
    modelEl.className = "animated-text";
    modelEl.dataset.index = String(index);
    modelEl.textContent = car.model;
    rightFrag.appendChild(modelEl);

    const groupEl = document.createElement("div");
    groupEl.className = "content__group";
    groupEl.dataset.index = String(index);

    const titleEl = document.createElement("h2");
    titleEl.className = "content__title";
    titleEl.textContent = car.title;

    const descEl = document.createElement("p");
    descEl.className = "content__description";
    descEl.textContent = car.description;

    groupEl.appendChild(titleEl);
    groupEl.appendChild(descEl);
    groupFrag.appendChild(groupEl);
  });

  leftColumn.appendChild(leftFrag);
  rightColumn.appendChild(rightFrag);
  groupList.appendChild(groupFrag);

  if (CARS[0]) {
    thumbnailImg.src = CARS[0].image;
    thumbnailImg.alt = CARS[0].title;
    thumbnailWrapper.setAttribute("aria-label", `View ${CARS[0].title} details`);
  }
}

renderCarShowcase();

const smoother = ScrollSmoother.create({
  smooth: 1.5,
  normalizeScroll: true,
});

const wrapper = document.querySelector(".dual-wave-wrapper");

if (wrapper) {
  const animation = new DualWaveAnimation(wrapper);
  const transition = new Transition({
    onOpen: () => smoother.paused(true),
    onClose: () => {
      smoother.paused(false);
      animation.updateThumbnailPosition();
    },
  });

  const fontsReady = Promise.race([
    document.fonts?.ready || Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);

  const allCarImages = CARS.flatMap((car) =>
    car.gallery?.length ? car.gallery : [car.image]
  );

  Promise.all([preloadImages(".dual-wave-wrapper", allCarImages), fontsReady]).then(() => {
    document.body.classList.remove("loading");
    animation.init();

    const thumbnailWrapper = wrapper.querySelector(".image-thumbnail-wrapper");
    const backBtn = document.querySelector(".content__back");

    const openCurrent = () => {
      if (transition.state !== "closed") return;
      transition.open(thumbnailWrapper, animation.activeIndex);
    };

    if (thumbnailWrapper) {
      thumbnailWrapper.addEventListener("click", openCurrent);
      thumbnailWrapper.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openCurrent();
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", () => transition.close());
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") transition.close();
    });
  });
}

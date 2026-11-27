import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { CARS } from "../data/cars.js";
import { preloadUrls } from "../utils.js";
import Marquee from "./Marquee.js";

gsap.registerPlugin(Flip, SplitText);

/** Image-to-content transition linked with per-car infinite detail gallery */
export default class Transition {
  constructor({ onOpen, onClose } = {}) {
    this.onOpen = onOpen;
    this.onClose = onClose;

    this.content = document.querySelector(".content");
    this.backdrop = document.querySelector(".content__backdrop");
    this.topbar = document.querySelector(".content__topbar");
    this.previewSlot = document.querySelector(".content__preview-slot");
    this.preview = document.querySelector(".content__preview-img");
    this.previewImg = this.preview.querySelector("img");
    this.groups = gsap.utils.toArray(".content__group");

    this.galleryEl = document.querySelector("[data-gallery]");
    this.galleryList = document.querySelector("[data-gallery-list]");
    this.previewIndex = document.querySelector("[data-preview-index]");

    this.marquee = new Marquee({
      element: this.galleryEl,
      list: this.galleryList,
      previewIndex: this.previewIndex,
      onSelect: (photoIndex) => this.switchPhoto(photoIndex),
    });

    this.activeWrapper = null;
    this.currentCar = null;
    this.currentPhotoIndex = 0;
    this.tl = null;
    this.split = null;
    this.state = "closed";

    this.preview.dataset.flipId = "preview";
  }

  /** Populate the infinite marquee strip with the selected car's photo collection */
  renderCarGallery(car) {
    if (!this.galleryList) return [];

    this.galleryList.innerHTML = "";
    const photos = car?.gallery?.length ? car.gallery : [car.image];
    const loops = Math.max(2, Math.ceil(28 / photos.length));
    const frag = document.createDocumentFragment();

    for (let loop = 0; loop < loops; loop += 1) {
      photos.forEach((src, photoIndex) => {
        const item = document.createElement("button");
        item.type = "button";
        const globalPos = loop * photos.length + photoIndex;
        item.className =
          globalPos % 4 === 2 ? "c-marquee__item wide" : "c-marquee__item";
        item.dataset.galleryImage = "";
        item.dataset.photoIndex = String(photoIndex);
        item.setAttribute(
          "aria-label",
          `${car.title} photo ${photoIndex + 1} of ${photos.length}`
        );

        const inner = document.createElement("div");
        inner.className = "c-marquee__item__inner";

        const img = document.createElement("img");
        img.src = src;
        img.alt = `${car.title} — detail ${photoIndex + 1}`;

        inner.appendChild(img);
        item.appendChild(inner);
        frag.appendChild(item);
      });
    }

    this.galleryList.appendChild(frag);
    const items = this.galleryList.querySelectorAll("[data-gallery-image]");
    this.marquee.setItems(items);
    return this.galleryList.querySelectorAll(".c-marquee__item__inner");
  }

  /** Animate thumbnail wrapper to editorial detail gallery */
  async open(thumbnailWrapper, index) {
    if (this.state !== "closed") return;
    this.state = "opening";
    this.activeWrapper = thumbnailWrapper;
    this.currentCar = CARS[index] || null;
    this.currentPhotoIndex = 0;

    if (this.currentCar?.gallery?.length) {
      preloadUrls(this.currentCar.gallery);
    }

    this.onOpen?.();

    await this.fillContent(thumbnailWrapper, index);

    if (this.state !== "opening") return;

    const { others } = this.parts();
    thumbnailWrapper.dataset.flipId = "preview";

    const state = Flip.getState(thumbnailWrapper);

    gsap.set(this.content, { display: "flex" });
    this.content.setAttribute("aria-hidden", "false");
    this.content.scrollTop = 0;

    const galleryInners = this.renderCarGallery(this.currentCar);
    this.marquee.measure();
    this.marquee.focusPhoto(0);

    gsap.set(this.backdrop, { autoAlpha: 0 });
    gsap.set(this.topbar, { autoAlpha: 0 });
    gsap.set(this.previewIndex, { autoAlpha: 0 });
    gsap.killTweensOf(thumbnailWrapper);
    gsap.set(thumbnailWrapper, { autoAlpha: 0 });

    this.split = new SplitText(".content__group.active > *", {
      type: "lines,chars",
      charsClass: "char",
    });

    this.tl = gsap
      .timeline({
        onComplete: () => {
          this.state = "open";
          this.marquee.enable();
        },
        onReverseComplete: () => this.reset(),
      })
      .to(others, { autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0)
      .to(this.backdrop, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0)
      .to(this.topbar, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0.35)
      .to(this.previewIndex, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0.5)
      .fromTo(
        galleryInners,
        {
          opacity: 0,
          clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)",
        },
        {
          duration: 0.9,
          opacity: 1,
          stagger: 0.02,
          ease: "expo.inOut",
          clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)",
          clearProps: "clipPath,opacity",
        },
        0.2
      )
      .add(
        Flip.from(state, {
          targets: this.preview,
          duration: 1.2,
          ease: "power4.inOut",
          absolute: true,
        }),
        0
      );

    this.split.lines.forEach((line, i) => {
      this.tl.fromTo(
        line.querySelectorAll(".char"),
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.008,
        },
        0.75 + i * 0.05
      );
    });
  }

  /** Switch the main preview image within the current car's photo collection */
  async switchPhoto(photoIndex) {
    if (this.state !== "open" || !this.currentCar) return;
    const photos = this.currentCar.gallery || [this.currentCar.image];
    const nextSrc = photos[photoIndex];
    if (!nextSrc || photoIndex === this.currentPhotoIndex) return;

    this.currentPhotoIndex = photoIndex;
    this.previewImg.src = nextSrc;
    this.previewImg.alt = `${this.currentCar.title} — photo ${photoIndex + 1}`;

    if (this.previewImg.complete && this.previewImg.naturalWidth > 0) {
      this.applyAspectRatio();
      return;
    }

    try {
      await this.previewImg.decode();
    } catch {
      // Safe fallback if decode rejects mid-swap
    }

    if (this.currentPhotoIndex !== photoIndex) return;
    this.applyAspectRatio();
  }

  /** Animate detail preview back to centered wave thumbnail */
  close() {
    if (this.state === "opening") {
      this.state = "closing";
      this.marquee.disable();

      if (!this.tl) {
        this.reset();
        return;
      }

      this.tl.reverse();
      return;
    }

    if (this.state !== "open") return;
    this.state = "closing";
    this.marquee.disable();

    const { others } = this.parts();
    const lines = this.split?.lines || [];

    this.tl = gsap
      .timeline({ onComplete: () => this.reset() })
      .to(
        lines,
        { autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: "power1.out" },
        0
      )
      .to(
        [this.topbar, this.galleryEl, this.previewIndex],
        { autoAlpha: 0, duration: 0.35, ease: "power2.out" },
        0
      )
      .add(
        Flip.fit(this.preview, this.activeWrapper, {
          duration: 1,
          ease: "power3.inOut",
          absolute: true,
        }),
        0
      )
      .to(
        this.backdrop,
        { autoAlpha: 0, duration: 0.5, ease: "power2.out" },
        0.5
      )
      .to(others, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0.5);

    if (this.currentPhotoIndex !== 0) {
      this.tl.to(
        this.preview,
        { autoAlpha: 0, duration: 0.2, ease: "power1.out" },
        0.8
      );
    }
  }

  applyAspectRatio() {
    if (
      window.matchMedia("(min-width: 1024px)").matches &&
      this.previewImg.naturalWidth > 0 &&
      this.previewImg.naturalHeight > 0
    ) {
      const ratio = `${this.previewImg.naturalWidth} / ${this.previewImg.naturalHeight}`;
      if (this.previewSlot) this.previewSlot.style.aspectRatio = ratio;
      this.preview.style.aspectRatio = ratio;
    } else {
      this.previewSlot?.style.removeProperty("aspect-ratio");
      this.preview.style.removeProperty("aspect-ratio");
    }
  }

  async fillContent(thumbnailWrapper, index) {
    const img = thumbnailWrapper.querySelector(".image-thumbnail");

    this.previewImg.src = img.src;
    this.previewImg.alt = img.alt;

    this.groups.forEach((group) =>
      group.classList.toggle("active", Number(group.dataset.index) === index)
    );

    try {
      await this.previewImg.decode();
    } catch {
      // Safe fallback if decode rejects mid-swap
    }

    this.applyAspectRatio();
  }

  parts() {
    return {
      others: gsap.utils.toArray(".wave-column-left, .wave-column-right"),
    };
  }

  reset() {
    this.marquee.disable();
    const wrapper = this.activeWrapper;

    if (wrapper) {
      delete wrapper.dataset.flipId;
      gsap.set(wrapper, { clearProps: "opacity,visibility" });
    }

    this.split?.revert();
    this.split = null;

    if (this.galleryList) {
      this.galleryList.innerHTML = "";
    }
    this.marquee.setItems([]);

    gsap.set(this.content, { display: "none" });
    this.content.setAttribute("aria-hidden", "true");
    gsap.set(this.backdrop, { clearProps: "all" });
    gsap.set(this.topbar, { clearProps: "all" });
    gsap.set(this.galleryEl, { clearProps: "all" });
    gsap.set(this.previewIndex, { clearProps: "all" });
    if (this.previewSlot) gsap.set(this.previewSlot, { clearProps: "all" });
    gsap.set(this.preview, { clearProps: "all" });
    gsap.set(this.previewImg, { clearProps: "all" });

    this.activeWrapper = null;
    this.currentCar = null;
    this.currentPhotoIndex = 0;
    this.tl = null;
    this.state = "closed";

    this.onClose?.();
  }
}

import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { CARS } from "../data/cars.js";
import Marquee from "./Marquee.js";

gsap.registerPlugin(Flip, SplitText);

/** Image-to-content transition linked with the detail carousel gallery */
export default class Transition {
  constructor({ onOpen, onClose } = {}) {
    this.onOpen = onOpen;
    this.onClose = onClose;

    this.content = document.querySelector(".content");
    this.backdrop = document.querySelector(".content__backdrop");
    this.topbar = document.querySelector(".content__topbar");
    this.preview = document.querySelector(".content__preview-img");
    this.previewImg = this.preview.querySelector("img");
    this.groups = gsap.utils.toArray(".content__group");

    this.galleryEl = document.querySelector("[data-gallery]");
    this.galleryList = document.querySelector("[data-gallery-list]");
    this.galleryItems = document.querySelectorAll("[data-gallery-image]");
    this.galleryInners = document.querySelectorAll(".c-marquee__item__inner");
    this.previewIndex = document.querySelector("[data-preview-index]");

    this.marquee = new Marquee({
      element: this.galleryEl,
      list: this.galleryList,
      items: this.galleryItems,
      previewIndex: this.previewIndex,
      onSelect: (carIndex) => this.switchCar(carIndex),
    });

    this.activeWrapper = null;
    this.openedIndex = 0;
    this.currentIndex = 0;
    this.tl = null;
    this.split = null;
    this.state = "closed";

    this.preview.dataset.flipId = "preview";
  }

  /** Animate thumbnail wrapper to editorial detail gallery */
  async open(thumbnailWrapper, index) {
    if (this.state !== "closed") return;
    this.state = "opening";
    this.activeWrapper = thumbnailWrapper;
    this.openedIndex = index;
    this.currentIndex = index;

    this.onOpen?.();

    await this.fillContent(thumbnailWrapper, index);

    if (this.state !== "opening") return;

    const { others } = this.parts();
    thumbnailWrapper.dataset.flipId = "preview";

    const state = Flip.getState(thumbnailWrapper);

    gsap.set(this.content, { display: "flex" });
    this.content.setAttribute("aria-hidden", "false");
    this.content.scrollTop = 0;

    this.marquee.measure();
    this.marquee.focusCar(index);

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
        this.galleryInners,
        {
          opacity: 0,
          clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)",
        },
        {
          duration: 0.9,
          opacity: 1,
          stagger: 0.025,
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

  /** Switch displayed car photo, title, and description from the marquee gallery */
  async switchCar(carIndex) {
    if (this.state !== "open" || carIndex === this.currentIndex) return;
    const car = CARS[carIndex];
    if (!car) return;

    this.currentIndex = carIndex;
    this.split?.revert();
    this.split = null;

    this.previewImg.src = car.image;
    this.previewImg.alt = car.title;

    try {
      await this.previewImg.decode();
    } catch {
      // Safe fallback if decode rejects mid-swap
    }

    this.applyAspectRatio();

    this.groups.forEach((group) =>
      group.classList.toggle("active", Number(group.dataset.index) === carIndex)
    );

    gsap.fromTo(
      this.previewImg,
      { opacity: 0.45 },
      { opacity: 1, duration: 0.4, ease: "power2.out", clearProps: "opacity" }
    );

    this.split = new SplitText(".content__group.active > *", {
      type: "lines,chars",
      charsClass: "char",
    });

    this.split.lines.forEach((line, i) => {
      gsap.fromTo(
        line.querySelectorAll(".char"),
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.65,
          ease: "power3.out",
          stagger: 0.006,
          delay: i * 0.04,
        }
      );
    });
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

    if (this.currentIndex !== this.openedIndex) {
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
      this.preview.style.aspectRatio = `${this.previewImg.naturalWidth} / ${this.previewImg.naturalHeight}`;
    } else {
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

    gsap.set(this.content, { display: "none" });
    this.content.setAttribute("aria-hidden", "true");
    gsap.set(this.backdrop, { clearProps: "all" });
    gsap.set(this.topbar, { clearProps: "all" });
    gsap.set(this.galleryEl, { clearProps: "all" });
    gsap.set(this.previewIndex, { clearProps: "all" });
    gsap.set(this.preview, { clearProps: "all" });
    gsap.set(this.previewImg, { clearProps: "all" });

    this.activeWrapper = null;
    this.tl = null;
    this.state = "closed";

    this.onClose?.();
  }
}

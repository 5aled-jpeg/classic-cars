import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(Flip, SplitText);

/** Image-to-content transition linked from Repo 2 */
export default class Transition {
  constructor({ onOpen, onClose } = {}) {
    this.onOpen = onOpen;
    this.onClose = onClose;

    this.content = document.querySelector(".content");
    this.backdrop = document.querySelector(".content__backdrop");
    this.preview = document.querySelector(".content__preview-img");
    this.previewImg = this.preview.querySelector("img");

    this.groups = gsap.utils.toArray(".content__group");

    this.activeWrapper = null;
    this.tl = null;
    this.split = null;
    this.state = "closed";

    this.preview.dataset.flipId = "preview";
  }

  /** Animate thumbnail wrapper to editorial detail view */
  async open(thumbnailWrapper, index) {
    if (this.state !== "closed") return;
    this.state = "opening";
    this.activeWrapper = thumbnailWrapper;

    this.onOpen?.();

    await this.fillContent(thumbnailWrapper, index);

    if (this.state !== "opening") return;

    const { others } = this.parts();
    thumbnailWrapper.dataset.flipId = "preview";

    const state = Flip.getState(thumbnailWrapper);

    gsap.set(this.content, { display: "block" });
    this.content.setAttribute("aria-hidden", "false");
    this.content.scrollTop = 0;

    gsap.set(this.backdrop, { autoAlpha: 0 });
    gsap.killTweensOf(thumbnailWrapper);
    gsap.set(thumbnailWrapper, { autoAlpha: 0 });

    this.split = new SplitText(".content__back, .content__group.active > *", {
      type: "lines,chars",
      charsClass: "char",
    });

    this.tl = gsap
      .timeline({
        onComplete: () => {
          this.state = "open";
        },
        onReverseComplete: () => this.reset(),
      })
      .to(others, { autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0)
      .to(this.backdrop, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, 0)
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
          duration: 1,
          ease: "power3.out",
          stagger: 0.01,
        },
        0.8 + i * 0.06
      );
    });
  }

  /** Animate detail preview back to centered wave thumbnail */
  close() {
    if (this.state === "opening") {
      this.state = "closing";

      if (!this.tl) {
        this.reset();
        return;
      }

      this.tl.reverse();
      return;
    }

    if (this.state !== "open") return;
    this.state = "closing";

    const { others } = this.parts();

    this.tl = gsap
      .timeline({ onComplete: () => this.reset() })
      .to(
        this.split.lines,
        { autoAlpha: 0, duration: 0.4, stagger: 0.04, ease: "power1.out" },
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

  parts() {
    return {
      others: gsap.utils.toArray(".wave-column-left, .wave-column-right"),
    };
  }

  reset() {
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
    gsap.set(this.preview, { clearProps: "all" });
    gsap.set(this.previewImg, { clearProps: "all" });

    this.activeWrapper = null;
    this.tl = null;
    this.state = "closed";

    this.onClose?.();
  }
}

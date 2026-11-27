import gsap from "gsap";

function lerp(p1, p2, t) {
  return p1 + (p2 - p1) * t;
}

function clamp(min, max, value) {
  return Math.max(min, Math.min(value, max));
}

/** Infinite horizontal thumbnail carousel adapted from scroll-infinite-carousel */
export default class Marquee {
  constructor({ element, list, previewIndex, onSelect } = {}) {
    this.element = element;
    this.list = list;
    this.items = [];
    this.previewIndex = previewIndex;
    this.onSelect = onSelect;

    this.isEnabled = false;
    this.isDown = false;
    this.hovered = false;
    this.hasInteracted = false;
    this.dragMoved = 0;
    this.activePhotoIndex = 0;
    this.rafId = null;
    this.direction = "up";
    this.velocityValue = 0.45;
    this.velocity = 0;

    this.scroll = {
      ease: 0.1,
      position: 0,
      current: 0,
      target: 0,
      last: 0,
    };

    this.onTouchDown = this.onTouchDown.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onTouchUp = this.onTouchUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onMouseMoveHover = this.onMouseMoveHover.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);
    this.onMouseEnter = this.onMouseEnter.bind(this);
    this.onListClick = this.onListClick.bind(this);
    this.onResize = this.onResize.bind(this);
    this.tick = this.tick.bind(this);

    this.bindEvents();
  }

  setItems(items) {
    this.items = [...(items || [])];
  }

  measure() {
    if (!this.list || this.items.length === 0) return;

    this.items.forEach((el) => {
      el.style.transform = "translate3d(0px, 0, 0)";
      el.extra = 0;
      el.position = 0;
      el.distortion = { current: 0, target: 0, ease: 0.12 };
    });

    const listRect = this.list.getBoundingClientRect();
    this.widthTotal = this.list.scrollWidth || listRect.width;

    this.items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      el.width = rect.width;
      el.offset = rect.left - listRect.left;
    });

    this.scroll.position = 0;
    this.scroll.current = 0;
    this.scroll.target = 0;
    this.scroll.last = 0;
  }

  focusPhoto(photoIndex) {
    this.activePhotoIndex = photoIndex;
    this.hasInteracted = false;

    const targetItem = this.items.find(
      (el) => Number(el.dataset.photoIndex) === photoIndex
    );
    if (targetItem && this.widthTotal > 0) {
      const shift = Math.max(0, targetItem.offset - 24);
      this.scroll.current = shift;
      this.scroll.target = shift;
      this.scroll.last = shift;
      this.layoutItems();
    }

    this.updateIndexIndicator(photoIndex);
    this.markActiveItems(photoIndex);
  }

  enable() {
    if (this.isEnabled) return;
    this.isEnabled = true;
    this.velocity = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  disable() {
    this.isEnabled = false;
    this.isDown = false;
    this.hovered = false;
    this.list?.classList.remove("dragging");
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  markActiveItems(photoIndex) {
    this.items.forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.photoIndex) === photoIndex);
    });
  }

  updateIndexIndicator(photoIndex) {
    if (!this.previewIndex) return;
    this.previewIndex.textContent = String(photoIndex + 1).padStart(3, "0");
  }

  selectItem(element, fromUser = true) {
    const photoIndex = Number(element.dataset.photoIndex);
    if (Number.isNaN(photoIndex)) return;

    this.updateIndexIndicator(photoIndex);
    this.markActiveItems(photoIndex);

    if (photoIndex !== this.activePhotoIndex) {
      this.activePhotoIndex = photoIndex;
      if (fromUser) {
        this.onSelect?.(photoIndex);
      }
    }
  }

  onListClick(event) {
    const item = event.target.closest("[data-gallery-image]");
    if (!item || !this.isEnabled) return;

    if (this.dragMoved > 6) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    this.hasInteracted = true;
    this.selectItem(item, true);
  }

  onTouchDown(event) {
    if (!this.isEnabled) return;
    this.isDown = true;
    this.dragMoved = 0;
    this.list.classList.add("dragging");
    this.scroll.position = this.scroll.current;
    this.startX = event.touches ? event.touches[0].clientX : event.clientX;
  }

  onTouchMove(event) {
    if (!this.isDown || !this.isEnabled) return;
    const x = event.touches ? event.touches[0].clientX : event.clientX;
    const delta = this.startX - x;
    this.dragMoved = Math.max(this.dragMoved, Math.abs(delta));
    if (this.dragMoved > 4) this.hasInteracted = true;
    this.scroll.target = this.scroll.position + delta * 1.8;
  }

  onTouchUp() {
    this.list?.classList.remove("dragging");
    this.isDown = false;
  }

  onWheel(event) {
    if (!this.isEnabled) return;
    const delta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY;
    if (Math.abs(delta) > 0) {
      this.hasInteracted = true;
      this.scroll.target += delta * 0.55;
    }
  }

  onMouseEnter() {
    this.hovered = true;
  }

  onMouseMoveHover(event) {
    if (!this.isEnabled) return;
    const rangeValue = 200;
    this.items.forEach((element) => {
      const rect = element.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const distance = Math.abs(dx);
      const value = rangeValue - clamp(-rangeValue, rangeValue, distance);
      element.distortion.target = gsap.utils.mapRange(0, rangeValue, 0, 18, value);
    });
  }

  onMouseLeave() {
    this.hovered = false;
    this.items.forEach((element) => {
      element.distortion.target = 0;
    });
  }

  onResize() {
    if (!this.isEnabled) return;
    const currentPhoto = this.activePhotoIndex;
    this.measure();
    this.focusPhoto(currentPhoto);
  }

  bindEvents() {
    if (!this.list) return;

    this.list.addEventListener("click", this.onListClick);
    this.list.addEventListener("mousedown", this.onTouchDown, { passive: true });
    window.addEventListener("mousemove", this.onTouchMove, { passive: true });
    window.addEventListener("mouseup", this.onTouchUp, { passive: true });

    this.list.addEventListener("touchstart", this.onTouchDown, { passive: true });
    this.list.addEventListener("touchmove", this.onTouchMove, { passive: true });
    this.list.addEventListener("touchend", this.onTouchUp, { passive: true });

    this.element?.addEventListener("wheel", this.onWheel, { passive: true });
    this.list.addEventListener("mouseenter", this.onMouseEnter);
    this.list.addEventListener("mousemove", this.onMouseMoveHover, { passive: true });
    this.list.addEventListener("mouseleave", this.onMouseLeave);
    window.addEventListener("resize", this.onResize);
  }

  layoutItems() {
    if (!this.widthTotal) return;

    this.items.forEach((element) => {
      element.position = -this.scroll.current - element.extra;
      const offset = element.position + element.offset + element.width;

      if (this.direction === "up" && offset < 0) {
        element.extra -= this.widthTotal;
      } else if (this.direction === "down" && offset > this.widthTotal) {
        element.extra += this.widthTotal;
      }

      element.position = -this.scroll.current - element.extra;
      element.style.transform = `translate3d(${Math.round(element.position)}px, 0, 0)`;
    });
  }

  tick() {
    if (!this.isEnabled) return;

    const autoDrift = this.hovered || this.isDown ? 0 : this.velocity;
    this.scroll.target += autoDrift;
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);

    if (this.scroll.current < this.scroll.last) {
      this.direction = "down";
      this.velocity = -this.velocityValue;
    } else if (this.scroll.current > this.scroll.last) {
      this.direction = "up";
      this.velocity = this.velocityValue;
    }

    const didMove = Math.abs(this.scroll.current - this.scroll.last) > 0.05;

    this.items.forEach((element) => {
      element.position = -this.scroll.current - element.extra;
      const offset = element.position + element.offset + element.width;

      if (this.direction === "up" && offset < 0) {
        element.extra -= this.widthTotal;
      } else if (this.direction === "down" && offset > this.widthTotal) {
        element.extra += this.widthTotal;
      }

      element.position = -this.scroll.current - element.extra;

      element.distortion.current = lerp(
        element.distortion.current,
        element.distortion.target,
        element.distortion.ease
      );

      const topPercent = element.distortion.current;
      const bottomPercent = 100 - topPercent;

      element.style.setProperty("--top-left-y", `${topPercent}%`);
      element.style.setProperty("--top-right-y", `${topPercent}%`);
      element.style.setProperty("--bottom-right-y", `${bottomPercent}%`);
      element.style.setProperty("--bottom-left-y", `${bottomPercent}%`);

      if (didMove) {
        element.style.transform = `translate3d(${Math.round(element.position)}px, 0, 0)`;

        if (this.hasInteracted && Math.abs(this.scroll.target - this.scroll.current) > 0.5) {
          const rect = element.getBoundingClientRect();
          if (rect.left <= 28 && rect.right >= 12) {
            this.selectItem(element, true);
          }
        }
      }
    });

    this.scroll.last = this.scroll.current;
    this.rafId = requestAnimationFrame(this.tick);
  }
}
